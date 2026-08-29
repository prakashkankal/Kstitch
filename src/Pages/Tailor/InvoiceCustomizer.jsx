import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_URL from '../../config/api';

const ENGLISH_TEMPLATE = `Hi {customerName},

Thank you for choosing {shopName}. We’re excited to let you know that your order has been successfully placed and is now being prepared.`;

const COMPLETED_TEMPLATE = `🎉 **Your Order is Ready!**

Your order has been completed and is ready for collection. Please visit **{shopName}** at your convenience to collect your order. 📦

Thank you for choosing us! We look forward to serving you again. 😊`;

const MARATHI_TEMPLATE = `नमस्कार {customerName},

{shopName} निवडल्याबद्दल धन्यवाद. आम्हाला आनंद आहे की तुमचा ऑर्डर यशस्वीपणे नोंदला गेला आहे आणि आता तयार होत आहे.`;

const COMPLETED_MARATHI_TEMPLATE = `🎉 तुमची Order ready आहे!

तुमची Order पूर्ण झाली आहे. कृपया तुमच्या सोयीनुसार **{shopName}** येथे येऊन तुमची Order घेऊन जा. 📦

तुमच्या विश्वासाबद्दल धन्यवाद! पुन्हा सेवा करण्याची आम्हाला आनंद होईल. 😊`;

const PRESET_OPTIONS = [
  { id: 'english', label: 'Preset 1 - English', value: ENGLISH_TEMPLATE },
  { id: 'marathi', label: 'Preset 2 - Marathi', value: MARATHI_TEMPLATE }
];

const COMPLETED_PRESET_OPTIONS = [
  { id: 'english', label: 'Preset 1 - English', value: COMPLETED_TEMPLATE },
  { id: 'marathi', label: 'Preset 2 - Marathi', value: COMPLETED_MARATHI_TEMPLATE }
];

const InvoiceCustomizer = () => {
  const navigate = useNavigate();
  const [tailorData, setTailorData] = useState(null);
  const [template, setTemplate] = useState(ENGLISH_TEMPLATE);
  const [completedTemplate, setCompletedTemplate] = useState(COMPLETED_TEMPLATE);
  const [selectedPreset, setSelectedPreset] = useState('english');
  const [completedPreset, setCompletedPreset] = useState('english');
  const [saving, setSaving] = useState(false);
  const [savingCompleted, setSavingCompleted] = useState(false);
  const [activeMode, setActiveMode] = useState('created');

  useEffect(() => {
    const userInfo = localStorage.getItem('userInfo');
    if (!userInfo) {
      navigate('/login');
      return;
    }

    try {
      const user = JSON.parse(userInfo);
      if (user.role !== 'tailor' && user.userType !== 'tailor') {
        navigate('/');
        return;
      }
      setTailorData(user);
      const savedTemplate = user.invoiceMessageTemplate || ENGLISH_TEMPLATE;
      const savedCompletedTemplate = user.orderCompletedMessageTemplate || COMPLETED_TEMPLATE;
      setTemplate(savedTemplate);
      setCompletedTemplate(savedCompletedTemplate);
      if (savedTemplate === ENGLISH_TEMPLATE) setSelectedPreset('english');
      else if (savedTemplate === MARATHI_TEMPLATE) setSelectedPreset('marathi');
      else setSelectedPreset('english');

      if (savedCompletedTemplate === COMPLETED_TEMPLATE) setCompletedPreset('english');
      else if (savedCompletedTemplate === COMPLETED_MARATHI_TEMPLATE) setCompletedPreset('marathi');
      else setCompletedPreset('english');
    } catch (error) {
      console.error('Error parsing user data:', error);
      navigate('/login');
    }
  }, [navigate]);

  const applyPreset = (presetId) => {
    const preset = PRESET_OPTIONS.find((option) => option.id === presetId);
    if (!preset) return;
    setSelectedPreset(presetId);
    setTemplate(preset.value || (template || ENGLISH_TEMPLATE));
  };

  const handleSave = async () => {
    if (!tailorData?.email) return;

    try {
      setSaving(true);
      const { data } = await axios.put(`${API_URL}/api/tailors/update-profile`, {
        email: tailorData.email,
        invoiceMessageTemplate: template
      });

      const updatedUser = { ...tailorData, ...data, invoiceMessageTemplate: data.invoiceMessageTemplate || template };
      localStorage.setItem('userInfo', JSON.stringify(updatedUser));
      setTailorData(updatedUser);
      alert('Order created WhatsApp message template saved successfully');
    } catch (error) {
      console.error('Error saving invoice template:', error);
      alert(error.response?.data?.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCompleted = async () => {
    if (!tailorData?.email) return;

    try {
      setSavingCompleted(true);
      const { data } = await axios.put(`${API_URL}/api/tailors/update-profile`, {
        email: tailorData.email,
        orderCompletedMessageTemplate: completedTemplate
      });

      const updatedUser = { ...tailorData, ...data, orderCompletedMessageTemplate: data.orderCompletedMessageTemplate || completedTemplate };
      localStorage.setItem('userInfo', JSON.stringify(updatedUser));
      setTailorData(updatedUser);
      alert('Order completed WhatsApp message template saved successfully');
    } catch (error) {
      console.error('Error saving completed template:', error);
      alert(error.response?.data?.message || 'Failed to save completed template');
    } finally {
      setSavingCompleted(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f0] px-4 py-6 md:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#8b5a3c]">Tailor settings</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-800">WhatsApp Invoice Message</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#6b4423] hover:text-[#6b4423]"
          >
            Back
          </button>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-5 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1">
            {[
              { id: 'created', label: 'Order Created' },
              { id: 'completed', label: 'Order Completed' }
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setActiveMode(mode.id)}
                className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeMode === mode.id
                    ? 'bg-[#6b4423] text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:text-[#6b4423]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {activeMode === 'created' ? (
            <>
              <div className="mb-4">
                <h2 className="text-xl font-bold text-slate-800">Custom WhatsApp message</h2>
              </div>

              <div className="mb-4 flex flex-wrap gap-3">
                {PRESET_OPTIONS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                      selectedPreset === preset.id
                        ? 'border-[#6b4423] bg-[#6b4423] text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#6b4423] hover:text-[#6b4423]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="mb-4 rounded-2xl border border-dashed border-[#d7c3b1] bg-[#faf4ef] px-4 py-3 text-xs text-slate-600">
                <div className="font-semibold text-slate-700 mb-2">Automatically appended to every message</div>
                <div>Order ID: {'{orderId}'}</div>
                <div>Due Date: {'{dueDate}'}</div>
                <div>Total Amount: ₹{'{totalAmount}'}</div>
                <div>Advance Paid: ₹{'{advanceAmount}'}</div>
                <div>Balance Due: ₹{'{balanceDue}'}</div>
              </div>

              <textarea
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                rows={12}
                placeholder="Type your custom message here..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#6b4423] focus:bg-white resize-none"
              />

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPreset('english');
                    setTemplate(ENGLISH_TEMPLATE);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#6b4423] hover:text-[#6b4423]"
                >
                  Reset to default
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-xl bg-[#6b4423] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#573619] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save template'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="text-xl font-bold text-slate-800">Custom WhatsApp message</h2>
              </div>

              <div className="mb-4 flex flex-wrap gap-3">
                {COMPLETED_PRESET_OPTIONS.map((preset) => (
                  <button
                    key={`${preset.id}-completed`}
                    type="button"
                    onClick={() => {
                      setCompletedPreset(preset.id);
                      setCompletedTemplate(preset.value || COMPLETED_TEMPLATE);
                    }}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                      completedPreset === preset.id
                        ? 'border-[#6b4423] bg-[#6b4423] text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#6b4423] hover:text-[#6b4423]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                value={completedTemplate}
                onChange={(e) => setCompletedTemplate(e.target.value)}
                rows={12}
                placeholder="Type your custom order completed message here..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#6b4423] focus:bg-white resize-none"
              />

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCompletedPreset('english');
                    setCompletedTemplate(COMPLETED_TEMPLATE);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#6b4423] hover:text-[#6b4423]"
                >
                  Reset to default
                </button>
                <button
                  type="button"
                  onClick={handleSaveCompleted}
                  disabled={savingCompleted}
                  className="rounded-xl bg-[#6b4423] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#573619] disabled:opacity-60"
                >
                  {savingCompleted ? 'Saving...' : 'Save template'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvoiceCustomizer;
