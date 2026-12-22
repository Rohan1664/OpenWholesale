import React, { useState } from 'react'
import { FiBarChart2, FiPieChart, FiTrendingUp, FiRefreshCw } from 'react-icons/fi'

const ChartTypeToggle = ({ chartType, setChartType, options }) => {
  return (
    <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => setChartType(option.value)}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
            chartType === option.value
              ? 'bg-white text-primary shadow-sm'
              : 'text-gray-600 hover:text-gray-800 hover:bg-gray-200'
          }`}
        >
          {option.icon}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  )
}

const EnhancedChartWrapper = ({ 
  children, 
  title, 
  subtitle, 
  isLoading, 
  onRefresh,
  chartType,
  setChartType,
  chartOptions,
  actionButtons
}) => {
  return (
    <div className="bg-white rounded-xl shadow-soft p-6 border border-border hover:shadow-md transition-shadow duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
        <div>
          <h3 className="text-lg font-semibold text-dark">{title}</h3>
          {subtitle && (
            <p className="text-xs text-secondary mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {/* Chart Type Toggle */}
          {chartOptions && chartType !== undefined && setChartType && (
            <ChartTypeToggle 
              chartType={chartType} 
              setChartType={setChartType} 
              options={chartOptions} 
            />
          )}
          
          {/* Refresh Button */}
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors duration-200"
              title="Refresh chart"
            >
              <FiRefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
          
          {/* Additional Action Buttons */}
          {actionButtons}
        </div>
      </div>

      {/* Chart Content */}
      <div className="relative">
        {isLoading ? (
          <div className="flex items-center justify-center h-[300px]">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <p className="text-sm text-secondary">Loading chart data...</p>
            </div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  )
}

export default EnhancedChartWrapper