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
import { Pie, Bar, Doughnut } from 'react-chartjs-2'
import { FiPieChart, FiBarChart2 } from 'react-icons/fi'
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

const COLORS = [
  'rgba(0, 136, 254, 0.8)',
  'rgba(0, 196, 159, 0.8)',
  'rgba(255, 187, 40, 0.8)',
  'rgba(255, 128, 66, 0.8)',
  'rgba(136, 132, 216, 0.8)',
  'rgba(130, 202, 157, 0.8)',
]

const SalesPieChart = ({ data, title, subtitle, isLoading, onRefresh }) => {
  const [chartType, setChartType] = useState('doughnut')

  const chartOptions = [
    { value: 'doughnut', label: 'Doughnut', icon: <FiPieChart className="w-3.5 h-3.5" /> },
    { value: 'pie', label: 'Pie', icon: <FiPieChart className="w-3.5 h-3.5" /> },
    { value: 'bar', label: 'Bar', icon: <FiBarChart2 className="w-3.5 h-3.5" /> },
  ]

  const chartData = {
    labels: data.map(item => item.name),
    datasets: [
      {
        data: data.map(item => item.value),
        backgroundColor: data.map((_, index) => COLORS[index % COLORS.length]),
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 10,
      }
    ]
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
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        titleColor: '#1F2937',
        bodyColor: '#6B7280',
        borderColor: '#E5E7EB',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: function(context) {
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((context.parsed / total) * 100).toFixed(1);
            return context.label + ': ₹' + context.parsed.toLocaleString() + ' (' + percentage + '%)';
          }
        }
      }
    },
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
        callbacks: {
          label: function(context) {
            return '₹' + context.parsed.y.toLocaleString();
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
        },
        ticks: {
          callback: function(value) {
            return '₹' + value.toLocaleString()
          },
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

  const renderChart = () => {
    switch (chartType) {
      case 'pie':
        return <Pie options={pieOptions} data={chartData} />
      case 'bar':
        const barData = {
          labels: data.map(item => item.name),
          datasets: [{
            label: 'Sales',
            data: data.map(item => item.value),
            backgroundColor: data.map((_, index) => COLORS[index % COLORS.length]),
            borderRadius: 6,
          }]
        }
        return <Bar options={barOptions} data={barData} />
      default:
        return <Doughnut options={pieOptions} data={chartData} />
    }
  }

  return (
    <EnhancedChartWrapper
      title={title || 'Sales by Category'}
      subtitle={subtitle || 'Revenue distribution across product categories'}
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

export default SalesPieChart