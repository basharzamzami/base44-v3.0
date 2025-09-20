// Data consistency test to verify logical integration
import { mockData } from '../services/mockData'

export const runDataConsistencyTest = () => {
  const results = {
    passed: 0,
    failed: 0,
    tests: []
  }

  // Test 1: Patient count consistency
  const patientCount = mockData.patients.length
  const healthcareKPI = mockData.kpis.healthcare.find(kpi => kpi.title === 'Active Patients')
  
  if (healthcareKPI && healthcareKPI.value === patientCount) {
    results.passed++
    results.tests.push({ test: 'Patient count consistency', status: 'PASS', details: `Healthcare KPI shows ${healthcareKPI.value} patients, patient table has ${patientCount} patients` })
  } else {
    results.failed++
    results.tests.push({ test: 'Patient count consistency', status: 'FAIL', details: `Healthcare KPI shows ${healthcareKPI?.value || 'N/A'} patients, patient table has ${patientCount} patients` })
  }

  // Test 2: Revenue consistency across charts
  const todayRevenue = mockData.dailyMetrics[mockData.dailyMetrics.length - 1].revenue
  const revenueKPI = mockData.kpis.business.find(kpi => kpi.title === 'Total Revenue')
  
  if (revenueKPI && revenueKPI.value === todayRevenue) {
    results.passed++
    results.tests.push({ test: 'Revenue consistency', status: 'PASS', details: `Revenue KPI shows $${revenueKPI.value}, today's chart data shows $${todayRevenue}` })
  } else {
    results.failed++
    results.tests.push({ test: 'Revenue consistency', status: 'FAIL', details: `Revenue KPI shows $${revenueKPI?.value || 'N/A'}, today's chart data shows $${todayRevenue}` })
  }

  // Test 3: User count consistency
  const todayUsers = mockData.dailyMetrics[mockData.dailyMetrics.length - 1].users
  const usersKPI = mockData.kpis.business.find(kpi => kpi.title === 'Active Users')
  
  if (usersKPI && usersKPI.value === todayUsers) {
    results.passed++
    results.tests.push({ test: 'User count consistency', status: 'PASS', details: `Users KPI shows ${usersKPI.value}, today's chart data shows ${todayUsers}` })
  } else {
    results.failed++
    results.tests.push({ test: 'User count consistency', status: 'FAIL', details: `Users KPI shows ${usersKPI?.value || 'N/A'}, today's chart data shows ${todayUsers}` })
  }

  // Test 4: Device usage adds up to total users
  const deviceTotal = mockData.chartData.deviceUsage.reduce((sum, device) => sum + device.value, 0)
  const deviceKPI = mockData.kpis.business.find(kpi => kpi.title === 'Active Users')
  
  if (deviceKPI && Math.abs(deviceTotal - deviceKPI.value) <= 2) { // Allow small variance
    results.passed++
    results.tests.push({ test: 'Device usage consistency', status: 'PASS', details: `Device usage totals ${deviceTotal}, users KPI shows ${deviceKPI.value}` })
  } else {
    results.failed++
    results.tests.push({ test: 'Device usage consistency', status: 'FAIL', details: `Device usage totals ${deviceTotal}, users KPI shows ${deviceKPI?.value || 'N/A'}` })
  }

  // Test 5: Workflow tasks reference real patients
  const patientNames = mockData.patients.map(p => p.name)
  const taskPatients = mockData.workflowTasks.map(t => t.patient)
  const allTasksReferenceRealPatients = taskPatients.every(name => patientNames.includes(name))
  
  if (allTasksReferenceRealPatients) {
    results.passed++
    results.tests.push({ test: 'Workflow task consistency', status: 'PASS', details: `All workflow tasks reference real patients: ${taskPatients.join(', ')}` })
  } else {
    results.failed++
    results.tests.push({ test: 'Workflow task consistency', status: 'FAIL', details: `Some workflow tasks reference non-existent patients` })
  }

  // Test 6: Discharge predictions are reasonable
  const dischargeData = mockData.chartData.dischargePredictions
  const allPredictionsReasonable = dischargeData.every(day => 
    day.predicted >= 0 && day.predicted <= 50 && 
    day.actual >= 0 && day.actual <= 50 &&
    day.target >= 0 && day.target <= 50
  )
  
  if (allPredictionsReasonable) {
    results.passed++
    results.tests.push({ test: 'Discharge predictions reasonable', status: 'PASS', details: `All discharge predictions are within reasonable range (0-50)` })
  } else {
    results.failed++
    results.tests.push({ test: 'Discharge predictions reasonable', status: 'FAIL', details: `Some discharge predictions are outside reasonable range` })
  }

  // Test 7: Denial reasons add up to 100%
  const denialTotal = mockData.chartData.denialReasons.reduce((sum, reason) => sum + reason.value, 0)
  
  if (denialTotal === 100) {
    results.passed++
    results.tests.push({ test: 'Denial reasons percentage', status: 'PASS', details: `Denial reasons add up to ${denialTotal}%` })
  } else {
    results.failed++
    results.tests.push({ test: 'Denial reasons percentage', status: 'FAIL', details: `Denial reasons add up to ${denialTotal}% (should be 100%)` })
  }

  return results
}

export default runDataConsistencyTest
