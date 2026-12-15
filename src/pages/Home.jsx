import { Link } from 'react-router-dom';
import { Printer, FileText, CheckCircle, Clock, Zap, MapPin, Phone, Mail, Instagram, Twitter, Facebook, ArrowRight } from 'lucide-react';
import printingMachine from '../assets/Printing Machine.png';
import architectureImg from '../assets/images/architecture.jpg';
import flyersImg from '../assets/images/flyers.jpg';
import postersImg from '../assets/images/posters.jpg';
import letterheadsImg from '../assets/images/letterheads.jpg';

const Home = () => {
  const services = [
    { title: 'Large-Format Printing', sizes: 'A3 – A0', examples: 'Ex. Architecture sheets, Large posters' },
    { title: 'Large-Format Scanning', sizes: 'A3 – A0', examples: 'Ex. Large blueprint scan' },
    { title: 'Normal', sizes: 'A4', examples: 'Print / Scan' },
  ];

  const portfolio = [
    { name: 'Architecture Sheets', category: 'Engineering', image: architectureImg },
    { name: 'Flyers', category: 'Promotional', image: flyersImg },
    { name: 'Posters', category: 'Events', image: postersImg },
    { name: 'Letterheads', category: 'Corporate', image: letterheadsImg },
  ];

  return (
    <div className="pt-20">
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center bg-primary overflow-hidden">
        <div className="absolute inset-0 bg-navy-gradient opacity-90 z-10" />
        <img
          src={printingMachine}
          className="absolute inset-0 w-full h-full object-cover"
          alt="Printing background"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 text-white">
          <div className="max-w-3xl space-y-8">
            <h1 className="text-6xl md:text-8xl font-black leading-tight tracking-tighter">
              Fast & Affordable <br />
              <span className="text-secondary">Printing Services</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 leading-relaxed max-w-2xl font-medium">
              Professional-grade prints at your doorstep. Upload your documents, choose your preferences, and let us handle the rest.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 pt-6">
              <Link to="/print" className="btn-primary py-5 px-12 text-xl flex items-center justify-center space-x-3">
                <span>Start Printing Now</span>
                <Zap className="w-6 h-6" />
              </Link>
              <Link to="/contact" className="btn-outline py-5 px-12 text-xl flex items-center justify-center">
                Get a Quote
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-32 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            <div className="space-y-8">
              <div className="inline-block px-4 py-2 bg-secondary/10 rounded-full">
                <span className="text-secondary font-bold uppercase tracking-widest text-sm">About Us</span>
              </div>
              <h2 className="text-5xl font-black text-primary leading-tight">
                Premium Quality Printing <br />
                <span className="text-secondary">at COMPASS PRINTZ</span>
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed font-medium">
                At COMPASS PRINTZ, we believe every document tells a story. Whether it's a corporate presentation, a marketing flyer, or a large-scale poster, we use state-of-the-art technology to ensure your vision is printed to perfection.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-6">
                <div className="flex items-start space-x-5">
                  <div className="bg-primary p-3 rounded-2xl shadow-xl shadow-primary/20"><CheckCircle className="w-8 h-8 text-secondary" /></div>
                  <div>
                    <h4 className="font-black text-primary text-lg">Eco-Friendly</h4>
                    <p className="text-gray-500">Sustainable inks & high-quality recycled paper options.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-5">
                  <div className="bg-primary p-3 rounded-2xl shadow-xl shadow-primary/20"><Clock className="w-8 h-8 text-secondary" /></div>
                  <div>
                    <h4 className="font-black text-primary text-lg">Fast Delivery</h4>
                    <p className="text-gray-500">Express 24-hour turnaround for all standard orders.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative">
              <img
                src={printingMachine}
                className="w-full h-auto object-contain"
                alt="Printing machine"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-32 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-navy-gradient opacity-50" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
            <h2 className="text-5xl font-black text-white">Our Specialized Services</h2>
            <p className="text-xl text-gray-400 font-medium">Professional printing solutions for every requirement.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {services.map((service, index) => (
              <div key={index} className="bg-primary-light/30 backdrop-blur-sm border border-primary-light/50 p-10 rounded-[2.5rem] group hover:bg-secondary transition-all duration-500 cursor-pointer">
                <div className="bg-secondary w-20 h-20 rounded-2xl flex items-center justify-center mb-8 group-hover:bg-primary group-hover:text-white transition-all duration-500 shadow-xl shadow-secondary/20 group-hover:shadow-primary/20">
                  <Printer className="w-10 h-10" />
                </div>
                <h3 className="text-3xl font-black mb-4 text-white group-hover:text-primary transition-colors">{service.title}</h3>
                <p className="text-gray-400 text-lg mb-8 group-hover:text-primary/80 transition-colors">{service.examples}</p>
                <div className="flex items-center justify-between pt-8 border-t border-white/10 group-hover:border-primary/10">
                  <span className="text-sm font-black text-secondary group-hover:text-primary uppercase tracking-widest">{service.sizes}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Portfolio Section */}
      <section className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-20 gap-8">
            <div className="max-w-2xl space-y-4">
              <h2 className="text-5xl font-black text-primary">Our Recent Work</h2>
              <p className="text-xl text-gray-500 font-medium">Excellence in every print, across various formats and industries.</p>
            </div>
            <Link to="/print" className="text-primary font-black flex items-center space-x-2 hover:text-secondary transition-colors group">
              <span className="text-lg">View All Projects</span>
              <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {portfolio.map((item, index) => (
              <div key={index} className="group relative overflow-hidden rounded-[2rem] shadow-2xl aspect-[4/5] bg-primary">
                <img
                  src={item.image}
                  className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700"
                  alt={item.name}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
                <div className="absolute inset-0 flex flex-col justify-end p-8 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                  <p className="text-secondary font-black uppercase tracking-widest text-xs mb-2">{item.category}</p>
                  <h4 className="text-white font-black text-2xl">{item.name}</h4>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="bg-navy-gradient rounded-[4rem] p-16 md:p-32 text-center text-white relative overflow-hidden shadow-[0_40px_100px_-20px_rgba(10,25,47,0.5)]">
            <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-secondary/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/2 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-[40rem] h-[40rem] bg-secondary/5 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/2" />
            <div className="relative z-10 space-y-10 max-w-3xl mx-auto">
              <h2 className="text-5xl md:text-7xl font-black tracking-tight">Ready to bring your ideas to life?</h2>
              <p className="text-2xl text-gray-400 font-medium">Get high-quality prints delivered to your door today. Fast, reliable, and professional.</p>
              <div className="pt-6">
                <Link to="/print" className="bg-secondary text-primary px-16 py-6 rounded-2xl font-black text-2xl hover:bg-secondary-dark transition-all duration-300 transform hover:-translate-y-2 inline-block shadow-2xl shadow-secondary/30">
                  Get Started Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
