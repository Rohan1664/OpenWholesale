import React, { useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js'
import { Bar, Pie, Doughnut } from 'react-chartjs-2'
import { FiBarChart2, FiPieChart } from 'react-icons/fi'
import EnhancedChartWrapper from './EnhancedChartWrapper'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
)

const COLORS = ['#FFBB28', '#0088FE', '#00C49F', '#FF8042', '#8884d8']

const OrdersChart = ({ data, title, subtitle, isLoading, onRefresh }) => {
  const [chartType, setChartType] = useState('bar')

  const chartOptions = [
    { value: 'bar', label: 'Bar', icon: <FiBarChart2 className="w-3.5 h-3.5" /> },
    { value: 'pie', label: 'Pie', icon: <FiPieChart className="w-3.5 h-3.5" /> },
    { value: 'doughnut', label: 'Doughnut', icon: <FiPieChart className="w-3.5 h-3.5" /> },
  ]

  const chartData = {
    labels: data.map(item => item.name),
    datasets: [
      {
        label: 'Orders',
        data: data.map(item => item.value),
        backgroundColor: data.map((_, index) => COLORS[index % COLORS.length]),
        borderColor: '#ffffff',
        borderWidth: 2,
        borderRadius: 6,
        hoverOffset: 10,
      }
    ]
  }

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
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

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          usePointStyle: true,
          padding: 15,
          font: { size: 12, weight: '500' },
          color: '#6B7280'
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((context.parsed / total) * 100).toFixed(1);
            return context.label + ': ' + context.parsed + ' (' + percentage + '%)';
          }
        }
      }
    },
  }

  const renderChart = () => {
    switch (chartType) {
      case 'pie':
        return <Pie options={pieOptions} data={chartData} />
      case 'doughnut':
        return <Doughnut options={pieOptions} data={chartData} />
      default:
        return <Bar options={barOptions} data={chartData} />
    }
  }

  return (
    <EnhancedChartWrapper
      title={title || 'Orders by Status'}
      subtitle={subtitle || 'Distribution of orders by their current status'}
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

export default OrdersChart