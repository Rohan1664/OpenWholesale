import React, { useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { FiBarChart2, FiPieChart } from 'react-icons/fi'
import EnhancedChartWrapper from './EnhancedChartWrapper'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

const StockChart = ({ data, title, subtitle, isLoading, onRefresh }) => {
  const [chartType, setChartType] = useState('stacked')

  const chartOptions = [
    { value: 'stacked', label: 'Stacked', icon: <FiBarChart2 className="w-3.5 h-3.5" /> },
    { value: 'grouped', label: 'Grouped', icon: <FiBarChart2 className="w-3.5 h-3.5" /> },
  ]

  const chartData = {
    labels: data.map(item => item.name),
    datasets: [
      {
        label: 'In Stock',
        data: data.map(item => item.inStock),
        backgroundColor: 'rgba(0, 196, 159, 0.7)',
        borderColor: 'rgb(0, 196, 159)',
        borderWidth: 2,
        borderRadius: 4,
      },
      {
        label: 'Low Stock (≤10)',
        data: data.map(item => item.lowStock),
        backgroundColor: 'rgba(255, 187, 40, 0.7)',
        borderColor: 'rgb(255, 187, 40)',
        borderWidth: 2,
        borderRadius: 4,
      },
      {
        label: 'Out of Stock',
        data: data.map(item => item.outOfStock),
        backgroundColor: 'rgba(255, 128, 66, 0.7)',
        borderColor: 'rgb(255, 128, 66)',
        borderWidth: 2,
        borderRadius: 4,
      }
    ]
  }

  const stackedOptions = {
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
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { font: { size: 11, weight: '500' } }
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { color: 'rgba(0, 0, 0, 0.05)' },
        ticks: { 
          stepSize: 1,
          font: { size: 11 }
        }
      },
    },
  }

  const groupedOptions = {
    ...stackedOptions,
    scales: {
      x: {
        stacked: false,
        grid: { display: false },
        ticks: { font: { size: 11, weight: '500' } }
      },
      y: {
        stacked: false,
        beginAtZero: true,
        grid: { color: 'rgba(0, 0, 0, 0.05)' },
        ticks: { 
          stepSize: 1,
          font: { size: 11 }
        }
      },
    },
  }

  const renderChart = () => {
    const options = chartType === 'stacked' ? stackedOptions : groupedOptions
    return <Bar options={options} data={chartData} />
  }

  return (
    <EnhancedChartWrapper
      title={title || 'Stock Levels by Category'}
      subtitle={subtitle || 'Monitor inventory levels across different product categories'}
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

export default StockChart