'use client'

import { useState, useCallback } from 'react'
import dynamic from 'next/dynamic'

// Import components
const CalculatorForm = dynamic(() => import('@/components/CalculatorForm'), {
  ssr: false,
  loading: () => <p>Loading calculator...</p>,
})

const ResultsDisplay = dynamic(() => import('@/components/ResultsDisplay'), {
  ssr: false,
  loading: () => <div>Loading results...</div>,
})

export default function Home() {
  const [calculationMode, setCalculationMode] = useState<'individual' | 'couple'>('couple')
  const [calculationResult, setCalculationResult] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCalculate = async (data: any) => {
    setIsLoading(true)
    setError(null)
    setCalculationResult(null)

    try {
      const endpoint = calculationMode === 'individual'
        ? '/api/calculate/enhanced/individual'
        : '/api/calculate/enhanced/couple'

      // Transform the data to match API expectations
      let requestBody: any
      if (calculationMode === 'individual') {
        requestBody = {
          ...data.individual,
          discountRate: data.assumptions?.discountRate,
        }
      } else {
        requestBody = {
          spouse1: data.couple.spouse1,
          spouse2: data.couple.spouse2,
          inflationRate: data.couple.inflationRate,
          discountRate: data.assumptions?.discountRate,
        }
      }

      console.log('Sending to API:', requestBody)

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Calculation failed')
      }

      const result = await response.json()
      console.log('Calculation result:', result)
      
      // Unwrap the result - API returns {type: 'couple', couple: {...}} or {type: 'individual', individual: {...}}
      // but ResultsDisplay expects the data directly
      const unwrappedResult = calculationMode === 'couple' ? result.couple : result.individual
      console.log('Unwrapped result:', unwrappedResult)
      console.log('Setting calculation result...')
      
      setCalculationResult(unwrappedResult)
      console.log('Result set!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      console.error('Calculation error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleModeChange = useCallback((mode: 'individual' | 'couple') => {
    console.log('MODE CHANGE CALLED! Changing to:', mode)
    setCalculationMode(mode)
    setCalculationResult(null)
    setError(null)
  }, [])

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <CalculatorForm
          mode={calculationMode}
          onCalculate={handleCalculate}
          isLoading={isLoading}
          onModeChange={handleModeChange}
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 font-medium">Error: {error}</p>
        </div>
      )}

      {isLoading && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-blue-800">Calculating your strategy...</p>
        </div>
      )}

      {calculationResult && !isLoading && (
        <ResultsDisplay
          result={calculationResult}
          mode={calculationMode}
        />
      )}
    </div>
  )
}
