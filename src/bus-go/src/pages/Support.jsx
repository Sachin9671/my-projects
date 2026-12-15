import React, { useState } from 'react';
import { FiChevronDown, FiSend, FiMessageSquare, FiMail } from 'react-icons/fi';
import { FAQS } from '../data';
import { useApp } from '../context/AppContext';
import { useForm } from '../hooks';
import { validateEmail } from '../utils';

function getBotReply(input) {
  const q = input.toLowerCase();
  if (q.includes('cancel') || q.includes('refund')) {
    return 'You can cancel any Confirmed ticket from Dashboard to My Bookings. Refunds are simulated immediately and show up within 3–5 business days.';
  }
  if (q.includes('promo') || q.includes('code') || q.includes('offer') || q.includes('discount')) {
    return 'Active promo codes include FIRST50 (50% off), STUDENT20 (20% off), FLAT100 (Rs. 100 off), and CASHBACK200. Apply them in Step 2 of Booking!';
  }
  if (q.includes('ticket') || q.includes('qr') || q.includes('print')) {
    return 'Your E-Ticket with QR code is generated right after payment and always accessible in Dashboard to My Bookings to View E-Ticket.';
  }
  if (q.includes('ladies') || q.includes('seat')) {
    return 'Pink seats on the interactive seat map indicate Ladies-Reserved seats. You can pick up to 6 seats per booking.';
  }
  return 'Thanks for reaching out to BusGo Support! You can check your bookings in Dashboard, test promo codes like FIRST50, or submit the contact form for detailed help.';
}

export default function Support() {
  const { toast } = useApp();
  const [openFaq, setOpenFaq] = useState(0);

  // Contact Form
  const contactForm = useForm(
    { name: '', email: '', subject: '', message: '' },
    (vals) => {
      const errs = {};
      if (!vals.name.trim()) errs.name = 'Name is required';
      if (!validateEmail(vals.email)) errs.email = 'Valid email required';
      if (!vals.message.trim()) errs.message = 'Please describe your issue';
      return errs;
    }
  );

  const handleContactSubmit = contactForm.handleSubmit(() => {
    toast.success('Support ticket submitted! Our team will respond shortly.');
    contactForm.resetForm();
  });

  // Live Chat Widget
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Hi! I am the BusGo Virtual Assistant. Ask me about cancellations, promo codes, tickets, or seat selection!',
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  const sendChat = (textToSend) => {
    const trimmed = (textToSend ?? chatInput).trim();
    if (!trimmed) return;
    const userMsg = { id: Date.now(), sender: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setChatInput('');

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'bot', text: getBotReply(trimmed) },
      ]);
    }, 450);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
          Help &amp; Assistance
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          BusGo Support Center
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse frequently asked questions, chat with our live assistant, or send us a message.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* FAQ Accordion */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-xl font-bold mb-4">Frequently Asked Questions</h2>
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold text-slate-900 dark:text-white"
                >
                  <span className="text-sm sm:text-base">{item.q}</span>
                  <FiChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-rose-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Chat & Contact Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Chat UI */}
          <div className="card overflow-hidden flex flex-col">
            <div className="bg-rose-600 px-5 py-3.5 text-white flex items-center gap-2.5">
              <FiMessageSquare className="h-5 w-5" />
              <div>
                <h3 className="text-sm font-bold">BusGo Live Chat</h3>
                <p className="text-[11px] text-rose-100">Instant Automated Help</p>
              </div>
            </div>

            <div className="h-64 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/40">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-rose-600 text-white rounded-br-none'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-4 py-2 flex flex-wrap gap-1.5 border-t border-slate-100 dark:border-slate-800">
              {['Refund policy?', 'Promo codes?', 'QR Ticket?'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendChat(q)}
                  className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChat();
              }}
              className="flex gap-2 border-t border-slate-100 dark:border-slate-800 p-3"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your question..."
                className="input-field py-2 text-xs"
              />
              <button type="submit" className="btn-primary px-3.5 py-2" aria-label="Send message">
                <FiSend className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Contact Form */}
          <form onSubmit={handleContactSubmit} className="card p-5 space-y-3.5">
            <h3 className="flex items-center gap-2 text-base font-bold">
              <FiMail className="text-rose-600" /> Send Us a Message
            </h3>
            <div>
              <input
                name="name"
                value={contactForm.values.name}
                onChange={contactForm.handleChange}
                placeholder="Your Name"
                className="input-field"
              />
              {contactForm.errors.name && (
                <p className="mt-1 text-xs text-rose-600">{contactForm.errors.name}</p>
              )}
            </div>
            <div>
              <input
                name="email"
                type="email"
                value={contactForm.values.email}
                onChange={contactForm.handleChange}
                placeholder="Email Address"
                className="input-field"
              />
              {contactForm.errors.email && (
                <p className="mt-1 text-xs text-rose-600">{contactForm.errors.email}</p>
              )}
            </div>
            <input
              name="subject"
              value={contactForm.values.subject}
              onChange={contactForm.handleChange}
              placeholder="Subject / PNR (Optional)"
              className="input-field"
            />
            <div>
              <textarea
                name="message"
                rows={3}
                value={contactForm.values.message}
                onChange={contactForm.handleChange}
                placeholder="Describe how we can help..."
                className="input-field"
              />
              {contactForm.errors.message && (
                <p className="mt-1 text-xs text-rose-600">{contactForm.errors.message}</p>
              )}
            </div>
            <button type="submit" className="btn-primary w-full">
              Submit Inquiry
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
