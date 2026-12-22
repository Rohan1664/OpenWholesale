import React, { useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line, Bar } from 'react-chartjs-2'
import { FiTrendingUp, FiBarChart2 } from 'react-icons/fi'
import EnhancedChartWrapper from './EnhancedChartWrapper'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const CustomerChart = ({ data, title, subtitle, isLoading, onRefresh }) => {
  const [chartType, setChartType] = useState('line')

  const chartOptions = [
    { value: 'line', label: 'Line', icon: <FiTrendingUp className="w-3.5 h-3.5" /> },
    { value: 'bar', label: 'Bar', icon: <FiBarChart2 className="w-3.5 h-3.5" /> },
  ]

  const chartData = {
    labels: data.map(item => item.name),
    datasets: [
      {
        label: 'Total Customers',
        data: data.map(item => item.customers),
        borderColor: 'rgb(136, 132, 216)',
        backgroundColor: 'rgba(136, 132, 216, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: 'rgb(136, 132, 216)',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        borderWidth: 3,
      },
      {
        label: 'New Customers',
        data: data.map(item => item.newCustomers),
        borderColor: 'rgb(130, 202, 157)',
        backgroundColor: 'rgba(130, 202, 157, 0.1)',
        fill: false,
        tension: 0.4,
        borderDash: [5, 5],
        pointRadius: 4,
        pointBackgroundColor: 'rgb(130, 202, 157)',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        borderWidth: 2,
      },
      {
        label: 'Active Customers',
        data: data.map(item => item.activeCustomers),
        borderColor: 'rgb(255, 198, 88)',
        backgroundColor: 'rgba(255, 198, 88, 0.1)',
        fill: false,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: 'rgb(255, 198, 88)',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        borderWidth: 2,
      }
    ]
  }

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20,
          font: { size: 12, weight: '500' },
          color: '#6B7280'
        }
      },
      tooltip: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        titleColor: '#1F2937',
        bodyColor: '#6B7280',
        borderColor: '#E5E7EB',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
        },
        ticks: {
          stepSize: 1,
          font: { size: 11 }
        }
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: { size: 11, weight: '500' }
        }
      }
    },
  }

  const barOptions = {
    ...lineOptions,
    plugins: {
      ...lineOptions.plugins,
      legend: {
        ...lineOptions.plugins.legend,
        position: 'top',
      }
    },
    scales: {
      ...lineOptions.scales,
      x: {
        ...lineOptions.scales.x,
        stacked: false,
      }
    }
  }

  const renderChart = () => {
    switch (chartType) {
      case 'bar':
        return <Bar options={barOptions} data={chartData} />
      default:
        return <Line options={lineOptions} data={chartData} />
    }
  }

  return (
    <EnhancedChartWrapper
      title={title || 'Customer Growth'}
      subtitle={subtitle || 'Track customer acquisition and engagement over time'}
      isLoading={isLoading}
      onRefresh={onRefresh}
      chartType={chartType}
      setChartType={setChartType}
      chartOptions={chartOptions}
    >
      <div style={{ height: '300px' }}>
        {renderChart()}
      </div>
    </EnhancedChartWrapper>
  )
}

export default CustomerChart