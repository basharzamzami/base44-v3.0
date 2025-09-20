import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class InteractiveObjectsApi {
  constructor() {
    this.api = axios.create({
      baseURL: `${API_BASE_URL}/api/functional`,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor for auth
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Object Management
  async getObjects(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.type) params.append('type', filters.type);
      if (filters.status) params.append('status', filters.status);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.offset) params.append('offset', filters.offset);

      const response = await this.api.get(`/objects?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching objects:', error);
      throw error;
    }
  }

  async getObject(objectId) {
    try {
      const response = await this.api.get(`/objects/${objectId}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching object ${objectId}:`, error);
      throw error;
    }
  }

  async createObject(objectData) {
    try {
      const response = await this.api.post('/objects', objectData);
      return response.data;
    } catch (error) {
      console.error('Error creating object:', error);
      throw error;
    }
  }

  async updateObject(objectId, updateData) {
    try {
      const response = await this.api.put(`/objects/${objectId}`, updateData);
      return response.data;
    } catch (error) {
      console.error(`Error updating object ${objectId}:`, error);
      throw error;
    }
  }

  async deleteObject(objectId) {
    try {
      const response = await this.api.delete(`/objects/${objectId}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting object ${objectId}:`, error);
      throw error;
    }
  }

  // Object Relationships
  async getRelatedObjects(objectId) {
    try {
      const response = await this.api.get(`/objects/${objectId}/related`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching related objects for ${objectId}:`, error);
      throw error;
    }
  }

  async getRelationships(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.source_id) params.append('source_id', filters.source_id);
      if (filters.target_id) params.append('target_id', filters.target_id);
      if (filters.relationship_type) params.append('relationship_type', filters.relationship_type);

      const response = await this.api.get(`/relationships?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching relationships:', error);
      throw error;
    }
  }

  async createRelationship(relationshipData) {
    try {
      const response = await this.api.post('/relationships', relationshipData);
      return response.data;
    } catch (error) {
      console.error('Error creating relationship:', error);
      throw error;
    }
  }

  // Object History
  async getObjectHistory(objectId) {
    try {
      const response = await this.api.get(`/objects/${objectId}/history`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching history for ${objectId}:`, error);
      throw error;
    }
  }

  // Object Metrics
  async getObjectMetrics(objectId) {
    try {
      const response = await this.api.get(`/objects/${objectId}/metrics`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching metrics for ${objectId}:`, error);
      throw error;
    }
  }

  // Object Actions
  async executeObjectAction(objectId, action, params = {}) {
    try {
      const response = await this.api.post(`/objects/${objectId}/actions`, {
        action,
        params
      });
      return response.data;
    } catch (error) {
      console.error(`Error executing action ${action} on ${objectId}:`, error);
      throw error;
    }
  }

  // System Metrics
  async getSystemMetrics() {
    try {
      const response = await this.api.get('/metrics');
      return response.data;
    } catch (error) {
      console.error('Error fetching system metrics:', error);
      throw error;
    }
  }

  // Specific Action Methods
  async startWorkflow(objectId, workflowType) {
    return this.executeObjectAction(objectId, 'start_workflow', { workflow_type: workflowType });
  }

  async createRelationship(objectId, targetId, relationshipType) {
    return this.executeObjectAction(objectId, 'create_relationship', {
      target_id: targetId,
      relationship_type: relationshipType
    });
  }

  async exportObject(objectId) {
    return this.executeObjectAction(objectId, 'export');
  }

  async shareObject(objectId) {
    return this.executeObjectAction(objectId, 'share');
  }

  async editObject(objectId, properties) {
    return this.executeObjectAction(objectId, 'edit', properties);
  }

  // Utility Methods
  async searchObjects(query, filters = {}) {
    try {
      const allObjects = await this.getObjects(filters);
      const searchResults = allObjects.objects.filter(obj => 
        obj.name.toLowerCase().includes(query.toLowerCase()) ||
        obj.description?.toLowerCase().includes(query.toLowerCase()) ||
        obj.type.toLowerCase().includes(query.toLowerCase())
      );
      
      return {
        status: 'success',
        objects: searchResults,
        count: searchResults.length
      };
    } catch (error) {
      console.error('Error searching objects:', error);
      throw error;
    }
  }

  async getObjectsByType(type) {
    return this.getObjects({ type });
  }

  async getObjectsByStatus(status) {
    return this.getObjects({ status });
  }

  // Real-time updates simulation
  subscribeToObjectUpdates(objectId, callback) {
    // In a real implementation, this would use WebSockets
    const interval = setInterval(async () => {
      try {
        const object = await this.getObject(objectId);
        callback(object);
      } catch (error) {
        console.error('Error in object update subscription:', error);
      }
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }

  subscribeToSystemUpdates(callback) {
    // In a real implementation, this would use WebSockets
    const interval = setInterval(async () => {
      try {
        const metrics = await this.getSystemMetrics();
        callback(metrics);
      } catch (error) {
        console.error('Error in system update subscription:', error);
      }
    }, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }
}

// Create and export a singleton instance
const interactiveObjectsApi = new InteractiveObjectsApi();
export default interactiveObjectsApi;
