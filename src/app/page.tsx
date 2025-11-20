'use client'

import { useState, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { EnhancedCalculationService } from '@/lib/services/EnhancedCalculationService'
import { config } from '@/lib/config'

// Import components
const CalculatorForm = dynamic(() => import('@/components/CalculatorForm'), {
  ssr: false,
  loading: () => <p>Loading calculator...</p>,
})

const ResultsDisplay = dynamic(() => import('@/components/ResultsDisplay'), {
  ssr: false,
  loading: () => <div>Loading results...</div>,
})

// Initialize calculation service
const enhancedCalculationService = new EnhancedCalculationService()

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
      let result: any

      if (calculationMode === 'individual') {
        // Validate required fields
        const individualData = data.individual
        if (!individualData.birthDate || !individualData.pia || !individualData.lifeExpectancy || individualData.inflationRate === undefined) {
          throw new Error('Missing required fields')
        }

        const effectiveDiscountRate = data.assumptions?.discountRate ?? config.calculationDefaults.DEFAULT_DISCOUNT_RATE

        // Use user-first calculation if claiming age is provided, otherwise use optimal calculation
        if (individualData.claimingAge !== undefined) {
          result = enhancedCalculationService.calculateIndividualUserSelected({
            birthDate: individualData.birthDate,
            pia: individualData.pia,
            lifeExpectancy: individualData.lifeExpectancy,
            inflationRate: individualData.inflationRate,
            discountRate: effectiveDiscountRate,
            userClaimingAge: individualData.claimingAge,
          })
        } else {
          result = enhancedCalculationService.calculateIndividualOptimal({
            birthDate: individualData.birthDate,
            pia: individualData.pia,
            lifeExpectancy: individualData.lifeExpectancy,
            inflationRate: individualData.inflationRate,
            discountRate: effectiveDiscountRate,
          })
        }
      } else {
        // Couple calculation
        const coupleData = data.couple
        if (!coupleData.spouse1 || !coupleData.spouse2 || coupleData.inflationRate === undefined) {
          throw new Error('Missing required fields')
        }

        const effectiveDiscountRate = data.assumptions?.discountRate ?? config.calculationDefaults.DEFAULT_DISCOUNT_RATE

        // Use user-first calculation if claiming ages are provided, otherwise use optimal calculation
        if (coupleData.spouse1.claimingAge !== undefined && coupleData.spouse2.claimingAge !== undefined) {
          result = enhancedCalculationService.calculateCoupleUserSelected({
            spouse1: coupleData.spouse1,
            spouse2: coupleData.spouse2,
            inflationRate: coupleData.inflationRate,
            discountRate: effectiveDiscountRate,
            userSpouse1Age: coupleData.spouse1.claimingAge,
            userSpouse2Age: coupleData.spouse2.claimingAge,
          })
        } else {
          result = enhancedCalculationService.calculateCoupleOptimal({
            spouse1: coupleData.spouse1,
            spouse2: coupleData.spouse2,
            inflationRate: coupleData.inflationRate,
            discountRate: effectiveDiscountRate,
          })
        }
      }

      console.log('Calculation result:', result)

      // Wrap result in CalculationResult format for ResultsDisplay component
      const wrappedResult: any = {
        type: calculationMode,
        [calculationMode]: result,
      }

      setCalculationResult(wrappedResult)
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
