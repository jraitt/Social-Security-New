/**
 * CalculatorForm Component
 *
 * Main form for collecting user inputs for Social Security benefit calculations.
 * User-first approach: users enter their desired claiming dates first.
 */

import React, { useState, useEffect } from 'react';
import {
  CalculationInput,
  AssumptionData,
} from '../types/calculator.types';

interface CalculatorFormProps {
  mode: 'individual' | 'couple';
  onCalculate: (data: CalculationInput) => void;
  isLoading: boolean;
  onModeChange?: (mode: 'individual' | 'couple') => void;
}

interface FormErrors {
  birthDate?: string;
  pia?: string;
  claimingDate?: string;
  spouse1BirthDate?: string;
  spouse1Pia?: string;
  spouse1ClaimingDate?: string;
  spouse2BirthDate?: string;
  spouse2Pia?: string;
  spouse2ClaimingDate?: string;
  spousalBenefitsDate?: string;
  inflationRate?: string;
}

const CalculatorForm: React.FC<CalculatorFormProps> = ({
  mode: initialMode,
  onCalculate,
  isLoading,
  onModeChange,
}) => {
  // Marital status (replaces the mode toggle)
  const [maritalStatus, setMaritalStatus] = useState<'single' | 'married'>('married');

  // Individual form state
  const [birthDate, setBirthDate] = useState('');
  const [pia, setPia] = useState('');
  const [claimingDate, setClaimingDate] = useState('');

  // Couple form state - Pre-filled with default values
  const [spouse1BirthDate, setSpouse1BirthDate] = useState('1963-12-02');
  const [spouse1Pia, setSpouse1Pia] = useState('4000');
  const [spouse1ClaimingDate, setSpouse1ClaimingDate] = useState('');

  const [spouse2BirthDate, setSpouse2BirthDate] = useState('1967-06-21');
  const [spouse2Pia, setSpouse2Pia] = useState('1700');
  const [spouse2ClaimingDate, setSpouse2ClaimingDate] = useState('');

  // Spousal benefits claiming date (optional, can be auto-calculated)
  const [spousalBenefitsDate, setSpousalBenefitsDate] = useState('');

  // Shared state
  const [inflationRate, setInflationRate] = useState('0');
  const [errors, setErrors] = useState<FormErrors>({});

  // Update mode when marital status changes
  useEffect(() => {
    if (onModeChange) {
      onModeChange(maritalStatus === 'single' ? 'individual' : 'couple');
    }
  }, [maritalStatus, onModeChange]);

  // Reset errors when marital status changes
  useEffect(() => {
    setErrors({});
  }, [maritalStatus]);

  /**
   * Calculate minimum eligible claiming date based on birth date
   * First eligible date is birth date + 62 years
   */
  const calculateMinClaimingDate = (birthDateStr: string): Date | null => {
    if (!birthDateStr) return null;

    const birth = new Date(birthDateStr);
    if (isNaN(birth.getTime())) return null;

    // Add 62 years to birth date for minimum claiming age
    const minDate = new Date(birth);
    minDate.setFullYear(minDate.getFullYear() + 62);

    return minDate;
  };

  /**
   * Calculate maximum eligible claiming date based on birth date
   * Maximum age is 70
   */
  const calculateMaxClaimingDate = (birthDateStr: string): Date | null => {
    if (!birthDateStr) return null;

    const birth = new Date(birthDateStr);
    if (isNaN(birth.getTime())) return null;

    // Add 70 years to birth date for maximum claiming age
    const maxDate = new Date(birth);
    maxDate.setFullYear(maxDate.getFullYear() + 70);

    return maxDate;
  };

  /**
   * Format date to YYYY-MM format for month input
   */
  const formatDateToMonth = (date: Date | null): string => {
    if (!date) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  /**
   * Get min/max for claiming date input
   */
  const getClaimingDateConstraints = (birthDateStr: string) => {
    const minDate = calculateMinClaimingDate(birthDateStr);
    const maxDate = calculateMaxClaimingDate(birthDateStr);

    return {
      min: formatDateToMonth(minDate),
      max: formatDateToMonth(maxDate),
    };
  };

  /**
   * Validate birth date
   */
  const validateBirthDate = (value: string): string | undefined => {
    if (!value) {
      return 'Birth date is required';
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return 'Invalid date format';
    }

    const currentYear = new Date().getFullYear();
    const birthYear = date.getFullYear();
    const age = currentYear - birthYear;

    if (age < 50 || age > 70) {
      return 'Age must be between 50 and 70 years';
    }

    return undefined;
  };

  /**
   * Validate PIA
   */
  const validatePia = (value: string): string | undefined => {
    if (!value) {
      return 'PIA is required';
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      return 'PIA must be a valid number';
    }

    if (numValue < 1 || numValue > 5000) {
      return 'PIA must be between $1 and $5,000';
    }

    return undefined;
  };

  /**
   * Validate claiming date
   */
  const validateClaimingDate = (claimingDateStr: string, birthDateStr: string): string | undefined => {
    if (!claimingDateStr) {
      return 'Claiming date is required';
    }

    if (!birthDateStr) {
      return 'Birth date must be entered first';
    }

    const claiming = new Date(claimingDateStr + '-01'); // Add day for parsing
    if (isNaN(claiming.getTime())) {
      return 'Invalid claiming date';
    }

    const minDate = calculateMinClaimingDate(birthDateStr);
    const maxDate = calculateMaxClaimingDate(birthDateStr);

    if (minDate && claiming < minDate) {
      return 'Cannot claim before age 62';
    }

    if (maxDate && claiming > maxDate) {
      return 'Cannot claim after age 70';
    }

    return undefined;
  };

  /**
   * Validate inflation rate
   */
  const validateInflationRate = (value: string): string | undefined => {
    if (value === '') {
      return undefined; // Allow empty, will default to 0
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      return 'Inflation rate must be a valid number';
    }

    if (numValue < 0 || numValue > 10) {
      return 'Inflation rate must be between 0% and 10%';
    }

    return undefined;
  };

  /**
   * Validate entire form
   */
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (maritalStatus === 'single') {
      newErrors.birthDate = validateBirthDate(birthDate);
      newErrors.pia = validatePia(pia);
      newErrors.claimingDate = validateClaimingDate(claimingDate, birthDate);
    } else {
      newErrors.spouse1BirthDate = validateBirthDate(spouse1BirthDate);
      newErrors.spouse1Pia = validatePia(spouse1Pia);
      newErrors.spouse1ClaimingDate = validateClaimingDate(spouse1ClaimingDate, spouse1BirthDate);

      newErrors.spouse2BirthDate = validateBirthDate(spouse2BirthDate);
      newErrors.spouse2Pia = validatePia(spouse2Pia);
      newErrors.spouse2ClaimingDate = validateClaimingDate(spouse2ClaimingDate, spouse2BirthDate);

      // Spousal benefits date is optional - only validate if provided
      if (spousalBenefitsDate) {
        // For now, just check it's a valid date format
        const spousalDate = new Date(spousalBenefitsDate + '-01');
        if (isNaN(spousalDate.getTime())) {
          newErrors.spousalBenefitsDate = 'Invalid date format';
        }
      }
    }

    newErrors.inflationRate = validateInflationRate(inflationRate);

    setErrors(newErrors);

    // Check if there are any errors
    return !Object.values(newErrors).some(error => error !== undefined);
  };

  /**
   * Convert claiming date (YYYY-MM) to claiming age
   */
  const calculateClaimingAge = (birthDateStr: string, claimingDateStr: string): number => {
    const birth = new Date(birthDateStr);
    const claiming = new Date(claimingDateStr + '-01');

    let age = claiming.getFullYear() - birth.getFullYear();
    const monthDiff = claiming.getMonth() - birth.getMonth();

    // If claiming month is before birth month, subtract a year
    if (monthDiff < 0 || (monthDiff === 0 && claiming.getDate() < birth.getDate())) {
      age--;
    }

    return age;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const assumptions: AssumptionData = {
      inflationRate: inflationRate ? parseFloat(inflationRate) / 100 : 0,
      useInflationAdjusted: inflationRate ? parseFloat(inflationRate) > 0 : false,
    };

    if (maritalStatus === 'single') {
      const claimingAge = calculateClaimingAge(birthDate, claimingDate);

      const calculationInput: CalculationInput = {
        mode: 'individual',
        individual: {
          birthDate,
          pia: parseFloat(pia),
          lifeExpectancy: 100,
          inflationRate: inflationRate ? parseFloat(inflationRate) / 100 : 0,
          claimingAge, // Add the user's selected claiming age
          claimingDate, // Add the user's selected claiming date
        },
        assumptions,
      };
      onCalculate(calculationInput);
    } else {
      const spouse1Age = calculateClaimingAge(spouse1BirthDate, spouse1ClaimingDate);
      const spouse2Age = calculateClaimingAge(spouse2BirthDate, spouse2ClaimingDate);

      const calculationInput: CalculationInput = {
        mode: 'couple',
        couple: {
          spouse1: {
            birthDate: spouse1BirthDate,
            pia: parseFloat(spouse1Pia),
            lifeExpectancy: 100,
            claimingAge: spouse1Age,
            claimingDate: spouse1ClaimingDate,
          },
          spouse2: {
            birthDate: spouse2BirthDate,
            pia: parseFloat(spouse2Pia),
            lifeExpectancy: 100,
            claimingAge: spouse2Age,
            claimingDate: spouse2ClaimingDate,
          },
          inflationRate: inflationRate ? parseFloat(inflationRate) / 100 : 0,
          spousalBenefitsDate: spousalBenefitsDate || undefined,
        },
        assumptions,
      };
      onCalculate(calculationInput);
    }
  };

  return (
    <div className="card">
      <h2 className="text-xl sm:text-2xl font-semibold mb-4 sm:mb-6">Calculate Your Benefits</h2>

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        {/* Marital Status Dropdown (replaces mode toggle) */}
        <div>
          <label htmlFor="maritalStatus" className="block text-sm font-medium text-gray-700 mb-2">
            Marital Status
          </label>
          <select
            id="maritalStatus"
            value={maritalStatus}
            onChange={(e) => setMaritalStatus(e.target.value as 'single' | 'married')}
            className="input-field"
            disabled={isLoading}
          >
            <option value="married">Married</option>
            <option value="single">Single</option>
          </select>
        </div>

        {/* Your Information (always shown) */}
        <div className="space-y-3 sm:space-y-4 p-3 sm:p-4 bg-gray-50 rounded-lg">
          <h3 className="text-base sm:text-lg font-semibold text-gray-800">Your Information</h3>

          {/* Birth Date */}
          <div>
            <label htmlFor="yourBirthDate" className="block text-sm font-medium text-gray-700 mb-2">
              Birth Date
            </label>
            <input
              type="date"
              id="yourBirthDate"
              value={maritalStatus === 'single' ? birthDate : spouse1BirthDate}
              onChange={(e) => {
                if (maritalStatus === 'single') {
                  setBirthDate(e.target.value);
                } else {
                  setSpouse1BirthDate(e.target.value);
                }
              }}
              onBlur={() => {
                const error = validateBirthDate(maritalStatus === 'single' ? birthDate : spouse1BirthDate);
                setErrors(prev => ({
                  ...prev,
                  [maritalStatus === 'single' ? 'birthDate' : 'spouse1BirthDate']: error
                }));
              }}
              className={`input-field ${
                (maritalStatus === 'single' ? errors.birthDate : errors.spouse1BirthDate) ? 'border-red-500' : ''
              }`}
              disabled={isLoading}
            />
            {(maritalStatus === 'single' ? errors.birthDate : errors.spouse1BirthDate) && (
              <p className="error-message">
                {maritalStatus === 'single' ? errors.birthDate : errors.spouse1BirthDate}
              </p>
            )}
          </div>

          {/* PIA */}
          <div>
            <label htmlFor="yourPia" className="block text-sm font-medium text-gray-700 mb-2">
              Primary Insurance Amount (PIA)
              <span className="text-gray-500 text-xs ml-2">Monthly benefit at full retirement age</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
              <input
                type="number"
                id="yourPia"
                value={maritalStatus === 'single' ? pia : spouse1Pia}
                onChange={(e) => {
                  if (maritalStatus === 'single') {
                    setPia(e.target.value);
                  } else {
                    setSpouse1Pia(e.target.value);
                  }
                }}
                onBlur={() => {
                  const error = validatePia(maritalStatus === 'single' ? pia : spouse1Pia);
                  setErrors(prev => ({
                    ...prev,
                    [maritalStatus === 'single' ? 'pia' : 'spouse1Pia']: error
                  }));
                }}
                placeholder="2000"
                min="1"
                max="5000"
                step="1"
                className={`input-field pl-8 ${
                  (maritalStatus === 'single' ? errors.pia : errors.spouse1Pia) ? 'border-red-500' : ''
                }`}
                disabled={isLoading}
              />
            </div>
            {(maritalStatus === 'single' ? errors.pia : errors.spouse1Pia) && (
              <p className="error-message">
                {maritalStatus === 'single' ? errors.pia : errors.spouse1Pia}
              </p>
            )}
          </div>

          {/* Claiming Date */}
          <div>
            <label htmlFor="yourClaimingDate" className="block text-sm font-medium text-gray-700 mb-2">
              Month / Year to Claim Benefits
              <span className="text-gray-500 text-xs ml-2">Age 62-70</span>
            </label>
            <input
              type="month"
              id="yourClaimingDate"
              value={maritalStatus === 'single' ? claimingDate : spouse1ClaimingDate}
              onChange={(e) => {
                if (maritalStatus === 'single') {
                  setClaimingDate(e.target.value);
                } else {
                  setSpouse1ClaimingDate(e.target.value);
                }
              }}
              onBlur={() => {
                const birthDateVal = maritalStatus === 'single' ? birthDate : spouse1BirthDate;
                const claimingDateVal = maritalStatus === 'single' ? claimingDate : spouse1ClaimingDate;
                const error = validateClaimingDate(claimingDateVal, birthDateVal);
                setErrors(prev => ({
                  ...prev,
                  [maritalStatus === 'single' ? 'claimingDate' : 'spouse1ClaimingDate']: error
                }));
              }}
              {...getClaimingDateConstraints(maritalStatus === 'single' ? birthDate : spouse1BirthDate)}
              className={`input-field ${
                (maritalStatus === 'single' ? errors.claimingDate : errors.spouse1ClaimingDate) ? 'border-red-500' : ''
              }`}
              disabled={isLoading}
            />
            {(maritalStatus === 'single' ? errors.claimingDate : errors.spouse1ClaimingDate) && (
              <p className="error-message">
                {maritalStatus === 'single' ? errors.claimingDate : errors.spouse1ClaimingDate}
              </p>
            )}
          </div>
        </div>

        {/* Spouse Information (only shown if married) */}
        {maritalStatus === 'married' && (
          <div className="space-y-3 sm:space-y-4 p-3 sm:p-4 bg-gray-50 rounded-lg">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800">Spouse Information</h3>

            {/* Birth Date */}
            <div>
              <label htmlFor="spouseBirthDate" className="block text-sm font-medium text-gray-700 mb-2">
                Birth Date
              </label>
              <input
                type="date"
                id="spouseBirthDate"
                value={spouse2BirthDate}
                onChange={(e) => setSpouse2BirthDate(e.target.value)}
                onBlur={() => {
                  const error = validateBirthDate(spouse2BirthDate);
                  setErrors(prev => ({ ...prev, spouse2BirthDate: error }));
                }}
                className={`input-field ${errors.spouse2BirthDate ? 'border-red-500' : ''}`}
                disabled={isLoading}
              />
              {errors.spouse2BirthDate && (
                <p className="error-message">{errors.spouse2BirthDate}</p>
              )}
            </div>

            {/* PIA */}
            <div>
              <label htmlFor="spousePia" className="block text-sm font-medium text-gray-700 mb-2">
                Primary Insurance Amount (PIA)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  type="number"
                  id="spousePia"
                  value={spouse2Pia}
                  onChange={(e) => setSpouse2Pia(e.target.value)}
                  onBlur={() => {
                    const error = validatePia(spouse2Pia);
                    setErrors(prev => ({ ...prev, spouse2Pia: error }));
                  }}
                  placeholder="2000"
                  min="1"
                  max="5000"
                  step="1"
                  className={`input-field pl-8 ${errors.spouse2Pia ? 'border-red-500' : ''}`}
                  disabled={isLoading}
                />
              </div>
              {errors.spouse2Pia && (
                <p className="error-message">{errors.spouse2Pia}</p>
              )}
            </div>

            {/* Claiming Date */}
            <div>
              <label htmlFor="spouseClaimingDate" className="block text-sm font-medium text-gray-700 mb-2">
                Month / Year to Claim Benefits
                <span className="text-gray-500 text-xs ml-2">Age 62-70</span>
              </label>
              <input
                type="month"
                id="spouseClaimingDate"
                value={spouse2ClaimingDate}
                onChange={(e) => setSpouse2ClaimingDate(e.target.value)}
                onBlur={() => {
                  const error = validateClaimingDate(spouse2ClaimingDate, spouse2BirthDate);
                  setErrors(prev => ({ ...prev, spouse2ClaimingDate: error }));
                }}
                {...getClaimingDateConstraints(spouse2BirthDate)}
                className={`input-field ${errors.spouse2ClaimingDate ? 'border-red-500' : ''}`}
                disabled={isLoading}
              />
              {errors.spouse2ClaimingDate && (
                <p className="error-message">{errors.spouse2ClaimingDate}</p>
              )}
            </div>
          </div>
        )}

        {/* Spousal Benefits Date (only shown if married, optional) */}
        {maritalStatus === 'married' && (
          <div className="space-y-3 sm:space-y-4 p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800">Spousal Benefits</h3>
            <p className="text-xs sm:text-sm text-gray-600">
              The app will automatically determine who qualifies for spousal benefits based on your PIAs.
              You can optionally specify when to claim spousal benefits.
            </p>

            <div>
              <label htmlFor="spousalBenefitsDate" className="block text-sm font-medium text-gray-700 mb-2">
                Month / Year to Claim Spousal Benefits (Optional)
              </label>
              <input
                type="month"
                id="spousalBenefitsDate"
                value={spousalBenefitsDate}
                onChange={(e) => setSpousalBenefitsDate(e.target.value)}
                className={`input-field ${errors.spousalBenefitsDate ? 'border-red-500' : ''}`}
                disabled={isLoading}
              />
              {errors.spousalBenefitsDate && (
                <p className="error-message">{errors.spousalBenefitsDate}</p>
              )}
            </div>
          </div>
        )}

        {/* Inflation Rate (shared) */}
        <div>
          <label htmlFor="inflationRate" className="block text-sm font-medium text-gray-700 mb-2">
            Annual Inflation Rate (%)
          </label>
          <input
            type="number"
            id="inflationRate"
            value={inflationRate}
            onChange={(e) => setInflationRate(e.target.value)}
            onBlur={() => {
              const error = validateInflationRate(inflationRate);
              setErrors(prev => ({ ...prev, inflationRate: error }));
            }}
            placeholder="0"
            min="0"
            max="10"
            step="0.1"
            className={`input-field ${errors.inflationRate ? 'border-red-500' : ''}`}
            disabled={isLoading}
          />
          {errors.inflationRate && (
            <p className="error-message">{errors.inflationRate}</p>
          )}
          <p className="text-xs text-gray-500 mt-1">
            Default is 0%. This affects the projection table calculations.
          </p>
        </div>

        {/* Submit Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Calculating...
              </span>
            ) : (
              'Calculate My Strategy'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CalculatorForm;
