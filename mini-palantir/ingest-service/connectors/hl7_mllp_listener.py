"""
HL7 MLLP Listener - Receives HL7 messages via MLLP protocol
Handles ADT, ORU, ORM, and other HL7 message types
"""

import asyncio
import logging
import socket
import time
from datetime import datetime
from typing import Dict, Any, Optional
import structlog

logger = structlog.get_logger()

class HL7MLLPListener:
    """HL7 MLLP (Minimal Lower Layer Protocol) listener"""
    
    def __init__(self, port: int, kafka_producer, topic: str, host: str = "0.0.0.0"):
        self.port = port
        self.host = host
        self.kafka_producer = kafka_producer
        self.topic = topic
        
        self.server = None
        self.is_running = False
        self.message_count = 0
        self.error_count = 0
        self.last_activity = None
        
        # MLLP protocol constants
        self.START_OF_BLOCK = b'\x0B'  # VT (Vertical Tab)
        self.END_OF_BLOCK = b'\x1C'    # FS (File Separator)
        self.CARRIAGE_RETURN = b'\x0D' # CR
        
    async def start(self):
        """Start the HL7 MLLP listener"""
        try:
            self.server = await asyncio.start_server(
                self._handle_client,
                self.host,
                self.port
            )
            
            self.is_running = True
            asyncio.create_task(self._run_server())
            
            logger.info("HL7 MLLP listener started", host=self.host, port=self.port)
            
        except Exception as e:
            logger.error("Failed to start HL7 MLLP listener", error=str(e))
            raise
    
    async def stop(self):
        """Stop the HL7 MLLP listener"""
        self.is_running = False
        if self.server:
            self.server.close()
            await self.server.wait_closed()
        logger.info("HL7 MLLP listener stopped")
    
    async def _run_server(self):
        """Run the server"""
        async with self.server:
            await self.server.serve_forever()
    
    async def _handle_client(self, reader, writer):
        """Handle incoming MLLP connection"""
        client_addr = writer.get_extra_info('peername')
        logger.info("HL7 client connected", client=client_addr)
        
        try:
            while self.is_running:
                # Read MLLP message
                message_data = await self._read_mllp_message(reader)
                
                if not message_data:
                    break
                
                # Process HL7 message
                await self._process_hl7_message(message_data, client_addr)
                
        except Exception as e:
            self.error_count += 1
            logger.error("Error handling HL7 client", client=client_addr, error=str(e))
        finally:
            writer.close()
            await writer.wait_closed()
            logger.info("HL7 client disconnected", client=client_addr)
    
    async def _read_mllp_message(self, reader) -> Optional[bytes]:
        """Read complete MLLP message"""
        try:
            # Read until we find START_OF_BLOCK
            while True:
                char = await reader.read(1)
                if not char:
                    return None
                if char == self.START_OF_BLOCK:
                    break
            
            # Read message content until END_OF_BLOCK
            message_parts = []
            while True:
                char = await reader.read(1)
                if not char:
                    return None
                if char == self.END_OF_BLOCK:
                    break
                message_parts.append(char)
            
            # Read CARRIAGE_RETURN
            cr = await reader.read(1)
            if cr != self.CARRIAGE_RETURN:
                logger.warning("Expected CR after END_OF_BLOCK")
            
            return b''.join(message_parts)
            
        except Exception as e:
            logger.error("Error reading MLLP message", error=str(e))
            return None
    
    async def _process_hl7_message(self, message_data: bytes, client_addr):
        """Process received HL7 message"""
        try:
            # Decode message
            message_text = message_data.decode('utf-8', errors='replace')
            
            # Parse HL7 message
            parsed_message = self._parse_hl7_message(message_text)
            
            # Create Kafka message
            kafka_message = {
                "raw_message": message_text,
                "parsed_message": parsed_message,
                "metadata": {
                    "source": "hl7_mllp",
                    "client_address": client_addr,
                    "message_type": parsed_message.get("message_type"),
                    "message_control_id": parsed_message.get("message_control_id"),
                    "received_timestamp": datetime.utcnow().isoformat()
                }
            }
            
            # Send to Kafka
            await self.kafka_producer.send_message(self.topic, kafka_message)
            self.message_count += 1
            self.last_activity = datetime.utcnow().isoformat()
            
            logger.info(
                "Processed HL7 message",
                message_type=parsed_message.get("message_type"),
                control_id=parsed_message.get("message_control_id")
            )
            
        except Exception as e:
            self.error_count += 1
            logger.error("Error processing HL7 message", error=str(e))
    
    def _parse_hl7_message(self, message_text: str) -> Dict[str, Any]:
        """Parse HL7 message into structured data"""
        try:
            lines = message_text.split('\r')
            if not lines:
                return {"error": "Empty message"}
            
            # Parse MSH (Message Header) segment
            msh_segment = lines[0]
            msh_fields = msh_segment.split('|')
            
            if len(msh_fields) < 12:
                return {"error": "Invalid MSH segment"}
            
            parsed = {
                "message_type": f"{msh_fields[8]}_{msh_fields[9]}" if len(msh_fields) > 9 else msh_fields[8],
                "message_control_id": msh_fields[9] if len(msh_fields) > 9 else None,
                "sending_application": msh_fields[2] if len(msh_fields) > 2 else None,
                "sending_facility": msh_fields[3] if len(msh_fields) > 3 else None,
                "receiving_application": msh_fields[4] if len(msh_fields) > 4 else None,
                "receiving_facility": msh_fields[5] if len(msh_fields) > 5 else None,
                "message_timestamp": msh_fields[6] if len(msh_fields) > 6 else None,
                "segments": []
            }
            
            # Parse other segments
            for line in lines[1:]:
                if line.strip():
                    segment = self._parse_hl7_segment(line)
                    if segment:
                        parsed["segments"].append(segment)
            
            return parsed
            
        except Exception as e:
            logger.error("Error parsing HL7 message", error=str(e))
            return {"error": str(e)}
    
    def _parse_hl7_segment(self, line: str) -> Optional[Dict[str, Any]]:
        """Parse individual HL7 segment"""
        try:
            if not line or len(line) < 3:
                return None
            
            segment_type = line[:3]
            fields = line.split('|')
            
            segment = {
                "type": segment_type,
                "fields": fields[1:] if len(fields) > 1 else []
            }
            
            # Parse specific segment types
            if segment_type == "PID":  # Patient Identification
                segment["patient_id"] = fields[3] if len(fields) > 3 else None
                segment["patient_name"] = fields[5] if len(fields) > 5 else None
                segment["date_of_birth"] = fields[7] if len(fields) > 7 else None
                segment["gender"] = fields[8] if len(fields) > 8 else None
            elif segment_type == "PV1":  # Patient Visit
                segment["visit_number"] = fields[19] if len(fields) > 19 else None
                segment["admission_type"] = fields[2] if len(fields) > 2 else None
                segment["admission_date"] = fields[44] if len(fields) > 44 else None
            elif segment_type == "OBX":  # Observation/Result
                segment["observation_id"] = fields[3] if len(fields) > 3 else None
                segment["observation_value"] = fields[5] if len(fields) > 5 else None
                segment["units"] = fields[6] if len(fields) > 6 else None
                segment["observation_date"] = fields[14] if len(fields) > 14 else None
            
            return segment
            
        except Exception as e:
            logger.error("Error parsing HL7 segment", error=str(e))
            return None
    
    async def get_status(self) -> Dict[str, Any]:
        """Get listener status"""
        return {
            "status": "running" if self.is_running else "stopped",
            "last_activity": self.last_activity,
            "error_count": self.error_count,
            "message_count": self.message_count,
            "port": self.port,
            "host": self.host
        }
