import { IndianRupee, Calculator, Info } from 'lucide-react';
import { calculatePrice, getPerPageRate } from '../firebaseService';

const PriceCalculator = ({ paperSize, printType, sheetType = 'Plain', copies, pages = 1, pricingConfig }) => {
  const pricePerPage = getPerPageRate(paperSize, printType, sheetType, pricingConfig);
  const totalPrice = calculatePrice(paperSize, printType, pages, copies, pricingConfig, sheetType);

  return (
    <div className="bg-primary rounded-[2.5rem] p-10 border border-primary-light shadow-2xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-navy-gradient opacity-50 z-0" />
      <div className="relative z-10">
        <div className="flex items-center space-x-4 mb-10">
          <div className="bg-secondary p-3 rounded-2xl shadow-lg shadow-secondary/20">
            <Calculator className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-3xl font-black text-white tracking-tight">Price Summary</h3>
        </div>

        <div className="space-y-6 mb-10">
          <div className="flex justify-between items-center">
            <span className="text-gray-400 font-bold uppercase tracking-widest text-xs">Paper Size ({paperSize}) - Per Page</span>
            <span className="font-black text-white text-lg">
              ₹{Number(pricePerPage).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 font-bold uppercase tracking-widest text-xs">Sheet Type</span>
            <span className="font-black text-white text-lg">{sheetType}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 font-bold uppercase tracking-widest text-xs">Print Type</span>
            <span className="font-black text-white text-lg">
              {printType === 'Black & White' ? 'Black & White' : 'Color'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 font-bold uppercase tracking-widest text-xs">Pages per copy</span>
            <span className="font-black text-white text-lg">{pages}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 font-bold uppercase tracking-widest text-xs">Number of copies</span>
            <span className="font-black text-white text-lg">x {copies}</span>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8">
          <div className="flex justify-between items-center">
            <span className="text-xl font-black text-gray-400 uppercase tracking-[0.2em]">Total</span>
            <div className="flex items-center space-x-2 text-4xl font-black text-secondary drop-shadow-[0_0_15px_rgba(255,184,0,0.3)]">
              <IndianRupee className="w-8 h-8" />
              <span>{totalPrice.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex items-start space-x-4 bg-white/5 p-5 rounded-2xl border border-white/5">
          <Info className="w-6 h-6 flex-shrink-0 text-secondary" />
          <p className="text-xs font-medium text-gray-400 leading-relaxed">Prices are inclusive of all taxes. Final price may vary based on page count and file complexity.</p>
        </div>
      </div>
    </div>
  );
};

export default PriceCalculator;
