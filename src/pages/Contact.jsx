import { Send, CheckCircle, MessageSquare } from 'lucide-react';
import { useState } from 'react';

const Contact = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const WHATSAPP_NUMBER = '917530054547';

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const text = [
      'New enquiry from COMPASS PRINTZ website',
      '',
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      '',
      'Message:',
      form.message
    ].join('\n');

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');

    setIsSubmitting(false);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 5000);
  };

  return (
    <div className="pt-32 pb-20 bg-gray-50 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-[3rem] p-8 lg:p-12 border border-gray-200 shadow-2xl">
          {submitted ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4 border border-green-200">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h2 className="text-3xl font-black text-primary">Opening WhatsApp…</h2>
              <p className="text-lg text-gray-600 font-medium max-w-md">
                We've prepared your message in WhatsApp. Just hit send and we'll get back to you shortly.
              </p>
              <button 
                onClick={() => {
                  setForm({ name: '', email: '', message: '' });
                  setSubmitted(false);
                }}
                className="btn-primary py-3 px-8 text-lg"
              >
                Send Another
              </button>
            </div>
          ) : (
            <>
              <div className="text-center mb-12">
                <div className="bg-secondary/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-secondary/20">
                  <MessageSquare className="w-8 h-8 text-primary" />
                </div>
                <h1 className="text-4xl font-black text-primary mb-4 tracking-tight">Contact Us</h1>
                <p className="text-gray-600 font-medium">Have a question? Drop us a message below.</p>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-xs font-black text-gray-700 uppercase tracking-widest ml-1">Full Name</label>
                    <input
                      required
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter your name"
                      className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-secondary focus:bg-white focus:outline-none transition-all duration-300 font-bold text-primary placeholder:text-gray-400 shadow-sm"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-xs font-black text-gray-700 uppercase tracking-widest ml-1">Email Address</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="your@email.com"
                      className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-secondary focus:bg-white focus:outline-none transition-all duration-300 font-bold text-primary placeholder:text-gray-400 shadow-sm"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-widest ml-1">Your Message</label>
                  <textarea
                    required
                    rows="5"
                    value={form.message}
                    onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
                    placeholder="How can we help you?"
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-200 rounded-2xl focus:border-secondary focus:bg-white focus:outline-none transition-all duration-300 font-bold text-primary placeholder:text-gray-400 resize-none shadow-sm"
                  ></textarea>
                </div>

                <button
                  disabled={isSubmitting}
                  type="submit"
                  className="w-full btn-primary py-5 text-xl flex items-center justify-center space-x-3 shadow-lg disabled:opacity-70 disabled:cursor-not-allowed group border-none"
                >
                  {isSubmitting ? (
                    <div className="w-6 h-6 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Send Message</span>
                      <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
