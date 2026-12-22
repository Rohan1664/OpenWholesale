import React, { useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler,
  ArcElement,
} from 'chart.js'
import { Bar, Line, Pie } from 'react-chartjs-2'
import { FiBarChart2, FiPieChart, FiTrendingUp } from 'react-icons/fi'
import EnhancedChartWrapper from './EnhancedChartWrapper'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
)

const RevenueChart = ({ data, title, subtitle, isLoading, onRefresh }) => {
  const [chartType, setChartType] = useState('bar')

  const chartOptions = [
    { value: 'bar', label: 'Bar', icon: <FiBarChart2 className="w-3.5 h-3.5" /> },
    { value: 'line', label: 'Line', icon: <FiTrendingUp className="w-3.5 h-3.5" /> },
  ]

  const colors = {
    revenue: {
      bg: 'rgba(136, 132, 216, 0.6)',
      border: 'rgb(136, 132, 216)',
    },
    orders: {
      bg: 'rgba(130, 202, 157, 0.6)',
      border: 'rgb(130, 202, 157)',
    }
  }

  const chartData = {
    labels: data.map(item => item.name),
    datasets: [
      {
        label: 'Revenue (₹)',
        data: data.map(item => item.revenue),
        backgroundColor: colors.revenue.bg,
        borderColor: colors.revenue.border,
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        borderRadius: 6,
        yAxisID: 'y',
      },
      {
        label: 'Orders',
        data: data.map(item => item.orders),
        backgroundColor: colors.orders.bg,
        borderColor: colors.orders.border,
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        borderRadius: 6,
        yAxisID: 'y1',
      }
    ]
  }

  const options = {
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
        callbacks: {
          label: function(context) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.dataset.label?.includes('Revenue')) {
              label += '₹' + context.parsed.y.toLocaleString();
            } else {
              label += context.parsed.y;
            }
            return label;
          }
        }
      }
    },
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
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
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        beginAtZero: true,
        grid: {
          drawOnChartArea: false,
        },
        ticks: {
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
      case 'line':
        return <Line options={options} data={chartData} />
      case 'pie':
        // For pie chart, we only show revenue data
        const pieData = {
          labels: data.map(item => item.name),
          datasets: [
            {
              label: 'Revenue',
              data: data.map(item => item.revenue),
              backgroundColor: [
                'rgba(136, 132, 216, 0.8)',
                'rgba(130, 202, 157, 0.8)',
                'rgba(255, 198, 88, 0.8)',
                'rgba(255, 128, 66, 0.8)',
                'rgba(0, 136, 254, 0.8)',
                'rgba(136, 132, 216, 0.8)',
              ],
              borderColor: '#ffffff',
              borderWidth: 2,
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
                font: { size: 12 },
              }
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  const total = context.dataset.data.reduce((a, b) => a + b, 0);
                  const percentage = ((context.parsed / total) * 100).toFixed(1);
                  return '₹' + context.parsed.toLocaleString() + ' (' + percentage + '%)';
                }
              }
            }
          }
        }
        return <Pie options={pieOptions} data={pieData} />
      default:
        return <Bar options={options} data={chartData} />
    }
  }

  return (
    <EnhancedChartWrapper
      title={title || 'Revenue & Orders Trend'}
      subtitle={subtitle || 'Monthly revenue and order statistics'}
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

export default RevenueChart