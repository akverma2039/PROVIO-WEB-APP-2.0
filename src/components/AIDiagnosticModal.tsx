import React, { useState } from 'react';
import { X, Sparkles, AlertTriangle, CheckCircle2, ShieldCheck, Zap, ArrowRight, Loader2 } from 'lucide-react';
import { ServiceOffer, ServiceCategory, AIDiagnosisResult } from '../types';

interface AIDiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
  services: ServiceOffer[];
  onStartBookingWithDiagnosis: (category: ServiceCategory, issueTitle: string, description: string, estimatedPrice: number) => void;
}

export const AIDiagnosticModal: React.FC<AIDiagnosticModalProps> = ({
  isOpen,
  onClose,
  services,
  onStartBookingWithDiagnosis
}) => {
  const [problemText, setProblemText] = useState('');
  const [selectedCategoryContext, setSelectedCategoryContext] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<AIDiagnosisResult | null>(null);

  if (!isOpen) return null;

  const popularSymptoms = [
    { text: "Main circuit breaker trips whenever I turn on AC", category: "electrical" },
    { text: "Kitchen sink is draining slowly and making gurgling sounds", category: "plumbing" },
    { text: "Washing machine won't spin and water is standing", category: "appliance" },
    { text: "Wall switch sparked when plugging in charger", category: "electrical" },
    { text: "Hot water heater is making popping sound and water is lukewarm", category: "plumbing" }
  ];

  const handleDiagnose = async (textToDiagnose?: string) => {
    const query = textToDiagnose || problemText;
    if (!query.trim()) return;

    setIsLoading(true);
    setDiagnosisResult(null);

    try {
      const response = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userProblemPrompt: query,
          serviceContext: selectedCategoryContext
        })
      });

      if (!response.ok) {
        throw new Error('Server returned error status');
      }

      const data = await response.json();
      setDiagnosisResult(data);
    } catch (err) {
      // Fallback result
      setDiagnosisResult({
        diagnosis: "Diagnostic scan suggests an active circuit or plumbing component fault that requires a licensed Provio technician.",
        category: query.toLowerCase().includes('water') || query.toLowerCase().includes('sink') ? 'plumbing' : query.toLowerCase().includes('washer') ? 'appliance' : 'electrical',
        urgency: 'Urgent',
        estimatedCostMin: 79,
        estimatedCostMax: 160,
        recommendedService: '30-Minute Flash Inspection & Repair',
        safetyAdvice: [
          'If sparks or active leaks exist, turn off the main circuit breaker or water valve.',
          'Keep children and pets away from the affected area.',
          'A certified Provio Pro can arrive within 30 minutes.'
        ]
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="relative bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden">

        {/* Modal Header */}
        <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-black/20 hover:bg-black/30 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/20 backdrop-blur-md">
              <Sparkles className="w-6 h-6 text-white animate-spin-slow" />
            </div>
            <div>
              <span className="text-xs font-bold tracking-wider uppercase bg-white/20 px-2.5 py-0.5 rounded-full text-white">
                Powered by Gemini AI
              </span>
              <h2 className="text-2xl font-black mt-1">Provio Home AI Diagnostic</h2>
            </div>
          </div>
          <p className="text-orange-100 text-xs sm:text-sm mt-2">
            Describe what's happening at home. Our AI identifies potential causes, safety protocols, and cost estimates.
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">

          {/* Symptom Input Form */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
              Describe your issue in plain words
            </label>
            <textarea
              rows={3}
              value={problemText}
              onChange={(e) => setProblemText(e.target.value)}
              placeholder="e.g., My kitchen ceiling fan stopped turning and smells slightly like warm plastic when turned on..."
              className="w-full p-4 rounded-2xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 text-sm font-medium text-gray-800 placeholder-gray-400 focus:outline-hidden transition-all"
            />

            {/* Quick symptom pills */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                Or tap a common issue:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {popularSymptoms.map((symptom, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setProblemText(symptom.text);
                      handleDiagnose(symptom.text);
                    }}
                    className="text-left text-xs bg-gray-50 hover:bg-orange-50 text-gray-700 hover:text-orange-900 border border-gray-200 hover:border-orange-300 px-3 py-1.5 rounded-xl transition-all"
                  >
                    {symptom.text}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => handleDiagnose()}
              disabled={isLoading || !problemText.trim()}
              className="w-full py-3.5 px-6 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analyzing Issue with Gemini AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Diagnose & Get Estimate</span>
                </>
              )}
            </button>
          </div>

          {/* AI Diagnostic Result Output */}
          {diagnosisResult && (
            <div className="bg-orange-50/60 border border-orange-200 rounded-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-300">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-orange-200/80">
                <div>
                  <span className={`inline-block text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    diagnosisResult.urgency === 'Immediate Safety Danger' ? 'bg-red-500 text-white animate-pulse' :
                    diagnosisResult.urgency === 'Urgent' ? 'bg-amber-500 text-white' : 'bg-blue-500 text-white'
                  }`}>
                    {diagnosisResult.urgency}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900 mt-1">
                    {diagnosisResult.recommendedService}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-500 font-medium block">Est. Repair Cost</span>
                  <span className="text-xl font-black text-orange-600">
                    ${diagnosisResult.estimatedCostMin} - ${diagnosisResult.estimatedCostMax}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  AI Diagnostic Analysis
                </h4>
                <p className="text-sm text-gray-800 leading-relaxed font-medium">
                  {diagnosisResult.diagnosis}
                </p>
              </div>

              {diagnosisResult.safetyAdvice && diagnosisResult.safetyAdvice.length > 0 && (
                <div className="bg-white/80 rounded-xl p-3 border border-orange-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <span>Safety Instructions:</span>
                  </div>
                  <ul className="text-xs text-gray-600 space-y-1 pl-5 list-disc">
                    {diagnosisResult.safetyAdvice.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2">
                <button
                  onClick={() => {
                    onStartBookingWithDiagnosis(
                      diagnosisResult.category,
                      diagnosisResult.recommendedService,
                      problemText,
                      diagnosisResult.estimatedCostMin
                    );
                    onClose();
                  }}
                  className="w-full py-3.5 px-6 bg-gray-900 hover:bg-black text-white font-bold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-orange-400 fill-orange-400" />
                  <span>Book Flash Pro Now ($0 Diagnostic Fee)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
