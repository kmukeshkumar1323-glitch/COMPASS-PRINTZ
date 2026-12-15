import { Mail, Phone, MapPin, Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';
import logo from '../assets/COMPASS PRINTZ.png';

const Footer = () => {
  return (
    <footer className="bg-primary text-gray-400 pt-24 pb-12 border-t border-primary-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-20">
        {/* Brand Section */}
        <div className="space-y-6">
          <Link to="/" className="flex items-center space-x-3 group">
            <img src={logo} alt="COMPASS PRINTZ" className="w-12 h-12 object-contain group-hover:scale-110 transition-transform duration-300" />
            <span className="text-2xl font-black text-white group-hover:text-secondary transition-colors">COMPASS PRINTZ</span>
          </Link>
          <p className="text-lg leading-relaxed font-medium">
            Your premium destination for high-quality printing services. Fast, affordable, and professional printing solutions for everyone.
          </p>
          <div className="flex space-x-5 pt-4">
            <a
              href="https://www.instagram.com/compass.printz?fqnt=bWtkb3lxZWY3ZzA="
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 rounded-xl bg-primary-light/50 flex items-center justify-center text-gray-400 hover:bg-secondary hover:text-primary transition-all duration-300"
            >
              <Instagram className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="text-white font-black text-xl mb-8 uppercase tracking-widest">Quick Links</h3>
          <ul className="space-y-4">
            <li><Link to="/" className="hover:text-secondary transition-colors font-medium">Home</Link></li>
            <li><Link to="/print" className="hover:text-secondary transition-colors font-medium">Start Printing</Link></li>
            <li><Link to="/orders" className="hover:text-secondary transition-colors font-medium">Track Orders</Link></li>
            <li><Link to="/contact" className="hover:text-secondary transition-colors font-medium">Contact Us</Link></li>
          </ul>
        </div>

        {/* Services */}
        <div>
          <h3 className="text-white font-black text-xl mb-8 uppercase tracking-widest">Our Services</h3>
          <ul className="space-y-4">
            <li className="hover:text-secondary transition-colors cursor-pointer font-medium">A4 Standard Printing</li>
            <li className="hover:text-secondary transition-colors cursor-pointer font-medium">A3 Poster Printing</li>
            <li className="hover:text-secondary transition-colors cursor-pointer font-medium">A2 Large Format</li>
            <li className="hover:text-secondary transition-colors cursor-pointer font-medium">Color & B/W Prints</li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h3 className="text-white font-black text-xl mb-8 uppercase tracking-widest">Contact Us</h3>
          <ul className="space-y-6">
            <li className="flex items-start space-x-4">
              <div className="bg-secondary/10 p-2 rounded-lg mt-1"><MapPin className="w-5 h-5 text-secondary" /></div>
              <span className="font-medium">VGN WINDSOR PARK, Melpakkam, Avadi, Chennai</span>
            </li>
            <li className="flex items-center space-x-4">
              <div className="bg-secondary/10 p-2 rounded-lg"><Phone className="w-5 h-5 text-secondary" /></div>
              <span className="font-medium">+91 75300 54547</span>
            </li>
            <li className="flex items-center space-x-4 border-b border-white/5 pb-6">
              <div className="bg-secondary/10 p-2 rounded-lg"><Mail className="w-5 h-5 text-secondary" /></div>
              <span className="font-medium">compassprintz.info@gmail.com</span>
            </li>
            <li className="pt-2 space-y-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Trade Name</span>
                <span className="text-sm font-bold text-white uppercase tracking-wider">COMPASS SOLUTIONS</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">GST Number</span>
                <span className="text-sm font-bold text-secondary tracking-widest font-mono">33BLNPB2461H1ZD</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 border-t border-primary-light text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em]">&copy; {new Date().getFullYear()} COMPASS PRINTZ. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
