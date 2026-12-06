import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { InAppConfirmModal } from './InAppConfirmModal';
import { ArticleRow } from './ArticleRow';
import { TreasuryView } from './TreasuryView';
import { SettingsModal } from './SettingsModal';
import { copyToClipboard } from '../lib/clipboard';
import { extractData } from '../lib/ocrExtractor';
import {
  PardonArticleRow,
  TreasuryEntry,
  ToastState,
  ConfirmModalState,
  TextCopyModalState,
  PRICES,
  WAIT_REQUIRED,
  TOTAL_CAP,
  SEED_SEVERITY,
  SPECIAL_ENTRIES,
  QUICK_ARTICLES,
} from '../types/pardon';
import {
  Sparkles,
  Upload,
  FileText,
  Check,
  Plus,
  RefreshCw,
  Copy,
  FileSearch,
  AlertTriangle,
  Zap,
  SlidersHorizontal,
  X,
  CheckCircle2,
  Undo2,
  Info,
  Scale,
  Landmark,
} from 'lucide-react';

const normKey = (str: string) => String(str || '').trim().toLowerCase();

const hoursSince = (dateStr: string, timeStr: string): number | null => {
  if (!dateStr || !timeStr) return null;
  const [d, mo, y] = dateStr.split('.').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  if (!d || !mo || !y || isNaN(h) || isNaN(mi)) return null;

  let dt = new Date(y, mo - 1, d, h, mi);
  if (isNaN(dt.getTime())) return null;

  const now = Date.now();
  if (dt.getTime() > now) {
    const prevYearDt = new Date(y - 1, mo - 1, d, h, mi);
    if (prevYearDt.getTime() <= now) {
      dt = prevYearDt;
    }
  }

  return (now - dt.getTime()) / 36e5;
};

const fuzzyMatchSpecial = (normCode: string) => {
  for (const key in SPECIAL_ENTRIES) {
    const keyNorm = normKey(key);
    if (normCode === keyNorm || normCode.includes(keyNorm) || keyNorm.startsWith(normCode)) {
      return SPECIAL_ENTRIES[key];
    }
  }
  return null;
};

const normalizeDateStr = (rawDateStr: string): string => {
  if (!rawDateStr) return '';
  const clean = rawDateStr.replace(/[^\d.]/g, '.').replace(/\.+/g, '.').replace(/^\.|\.$/g, '');
  const parts = clean.split('.');
  const now = new Date();
  const currentYear = now.getFullYear();

  if (parts.length >= 2) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    let year = currentYear;

    if (parts.length >= 3 && parts[2]) {
      const yStr = parts[2];
      if (yStr.length === 2) {
        year = 2000 + parseInt(yStr, 10);
      } else if (yStr.length === 4) {
        year = parseInt(yStr, 10);
      }
    } else {
      const dNum = parseInt(day, 10);
      const mNum = parseInt(month, 10);
      const testDate = new Date(currentYear, mNum - 1, dNum, 23, 59, 59);
      year = testDate.getTime() > now.getTime() ? currentYear - 1 : currentYear;
    }
    return `${day}.${month}.${year}`;
  }
  return rawDateStr;
};

export default function PardonCalculatorView() {
  const [mainTab, setMainTab] = useState<'calculator' | 'treasury'>('calculator');

  // Citizen Form
  const [fio, setFio] = useState('');
  const [passport, setPassport] = useState('');

  // Daily Debt
  const [previousDebt, setPreviousDebt] = useState(() => {
    try {
      return localStorage.getItem('pardon_daily_accumulated_debt') || '0';
    } catch {
      return '0';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pardon_daily_accumulated_debt', previousDebt);
    } catch {}
  }, [previousDebt]);

  // Articles Table
  const [rows, setRows] = useState<PardonArticleRow[]>([]);
  const rowSeqRef = useRef(1);
  const [severityDict] = useState<Record<string, string>>(() => ({ ...SEED_SEVERITY }));

  // Treasury Ledger
  const [treasuryEntries, setTreasuryEntries] = useState<TreasuryEntry[]>(() => {
    try {
      const saved = localStorage.getItem('treasuryData');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('treasuryData', JSON.stringify(treasuryEntries));
    } catch {}
  }, [treasuryEntries]);

  // OCR & AI States
  const [currentMethod, setCurrentMethod] = useState<'tesseract' | 'groq'>('tesseract');
  const [apiKey, setApiKey] = useState(() => {
    try { return localStorage.getItem('groq_api_key') || ''; } catch { return ''; }
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState('image/png');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [manualText, setManualText] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);
  const [showReportBox, setShowReportBox] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Notifications & Modals
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const [textCopyModal, setTextCopyModal] = useState<TextCopyModalState | null>(null);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const tesseractWorkerRef = useRef<any>(null);

  const notifyToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now().toString();
    setToast({ id, message: msg, type });
    setTimeout(() => {
      setToast(prev => (prev?.id === id ? null : prev));
    }, 2600);
  }, []);

  const notifyToastWithUndo = useCallback((msg: string, onUndo: () => void) => {
    const id = Date.now().toString();
    setToast({
      id,
      message: msg,
      type: 'info',
      action: {
        label: 'Отменить',
        onClick: () => {
          onUndo();
          setToast(null);
        }
      }
    });
    setTimeout(() => {
      setToast(prev => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  const handleImageFile = useCallback((file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      notifyToast('Поддерживаются только изображения (PNG, JPG, WEBP)', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setUploadedFileName(file.name);
      setUploadedMime(file.type || 'image/png');
      setUploadedBase64(dataUrl.split(',')[1]);
      setImagePreview(dataUrl);
      notifyToast('Снимок прикреплён. Нажмите «Распознать»', 'success');
    };
    reader.readAsDataURL(file);
  }, [notifyToast]);

  const handleClearImage = useCallback(() => {
    setImagePreview(null);
    setUploadedFileName('');
    setUploadedBase64(null);
  }, []);

  // Global Drag & Drop + Ctrl+V Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            handleImageFile(file);
            break;
          }
        }
      }
    };

    const handleWindowDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.types?.includes('Files')) setIsGlobalDragging(true);
    };

    const handleWindowDragLeave = (e: DragEvent) => {
      e.preventDefault();
      if (e.relatedTarget === null) setIsGlobalDragging(false);
    };

    const handleWindowDrop = (e: DragEvent) => {
      e.preventDefault();
      setIsGlobalDragging(false);
      if (e.dataTransfer?.files?.[0]) handleImageFile(e.dataTransfer.files[0]);
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('dragover', handleWindowDragOver);
    window.addEventListener('dragleave', handleWindowDragLeave);
    window.addEventListener('drop', handleWindowDrop);

    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('dragover', handleWindowDragOver);
      window.removeEventListener('dragleave', handleWindowDragLeave);
      window.removeEventListener('drop', handleWindowDrop);
    };
  }, [handleImageFile]);

  const preprocessCanvasForOcr = (dataUrl: string, isTesseract = true): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        canvas.width = Math.round(img.width * 1.5);
        canvas.height = Math.round(img.height * 1.5);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, Math.round(canvas.height * 0.075));
        if (isTesseract) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;
          for (let i = 0; i < data.length; i += 4) {
            let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            gray = 255 - gray;
            const contrast = 128;
            const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
            const newValue = Math.max(0, Math.min(255, factor * (gray - 128) + 128));
            data[i] = data[i + 1] = data[i + 2] = newValue;
          }
          ctx.putImageData(imgData, 0, 0);
        }
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const loadTesseractScript = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if ((window as any).Tesseract) { resolve(); return; }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Не удалось загрузить OCR'));
      document.head.appendChild(script);
    });
  };

  const cleanOcrText = (text: string) => {
    return text
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !/gta\s*5\s*rp/i.test(l) && !/database\.gov/i.test(l) && l.length > 3)
      .join('\n');
  };

  const doTesseractOCR = async (): Promise<string | null> => {
    if (!uploadedBase64) return null;
    try { await loadTesseractScript(); } catch { return null; }
    const Tesseract = (window as any).Tesseract;
    setOcrProgress(20);
    try {
      if (!tesseractWorkerRef.current) {
        tesseractWorkerRef.current = await Tesseract.createWorker('rus+eng', 1, {
          logger: (m: any) => m.status === 'recognizing text' && setOcrProgress(Math.round(35 + m.progress * 55))
        });
      }
      const preprocessedUrl = await preprocessCanvasForOcr(`data:${uploadedMime};base64,${uploadedBase64}`, true);
      const result = await tesseractWorkerRef.current.recognize(preprocessedUrl);
      setOcrProgress(100);
      const text = cleanOcrText(result.data.text);
      setManualText(text);
      return text;
    } catch (err: any) {
      notifyToast(`Ошибка OCR: ${err.message}`, 'error');
      return null;
    }
  };

  const doGroqAnalysis = async (): Promise<string | null> => {
    if (!apiKey.trim()) {
      setIsSettingsOpen(true);
      notifyToast('Укажите Groq API Key в настройках', 'error');
      return null;
    }
    if (!uploadedBase64) return null;
    setOcrProgress(40);
    const preprocessedUrl = await preprocessCanvasForOcr(`data:${uploadedMime};base64,${uploadedBase64}`, false);
    const prompt = `Ты эксперт по анализу database.gov (GTA5RP). Извлеки Имя_Фамилия, номер паспорта и список судимостей. Ответ JSON: {"name": "...", "passport": "...", "records": [{"time": "HH:MM", "date": "DD.MM.YYYY", "article": "..."}]}`;
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey.trim() },
        body: JSON.stringify({
          model: 'llama-3.2-90b-vision-preview',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: preprocessedUrl } }] }],
          temperature: 0.1
        })
      });
      const data = await resp.json();
      const raw = data.choices?.[0]?.message?.content || '';
      setOcrProgress(100);
      return raw;
    } catch (err: any) {
      notifyToast(`Ошибка Groq: ${err.message}`, 'error');
      return null;
    }
  };

  const parseTextToRows = useCallback((rawText: string) => {
    const { name: foundName, passport: foundPass } = extractData(rawText);
    if (foundName) setFio(foundName);
    if (foundPass) setPassport(foundPass);
    const newParsedRows: PardonArticleRow[] = [];
    const lines = rawText.split('\n');
    let currentSeq = rowSeqRef.current;

    lines.forEach((line) => {
      const dtMatch = line.match(/(\d{1,2}[:;]\d{2})\s+(\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?)/) ||
                      line.match(/(\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?)\s+(\d{1,2}[:;]\d{2})/);

      if (dtMatch) {
        let time = dtMatch[1], date = dtMatch[2];
        if (!time.includes(':') && !time.includes(';')) {
          date = dtMatch[1];
          time = dtMatch[2];
        }
        time = time.replace(';', ':');
        const normDate = normalizeDateStr(date);
        const tokens = line.split(/[\s\-]+/);
        tokens.forEach(t => {
          if (/^\d{1,2}\.\d{1,2}$/.test(t)) {
            newParsedRows.push({
              id: `r-${currentSeq++}`,
              code: t,
              date: normDate,
              time,
              tyazhest: severityDict[normKey(t)] || 'medium'
            });
          }
        });
      }
    });

    rowSeqRef.current = currentSeq;
    setRows(newParsedRows);
    notifyToast(`Разобрано статей: ${newParsedRows.length}`, 'success');
  }, [severityDict, notifyToast]);

  const handleAnalyzeImage = async () => {
    setIsAnalyzing(true);
    const raw = currentMethod === 'tesseract' ? await doTesseractOCR() : await doGroqAnalysis();
    if (raw) {
      const rawTrimmed = raw.trim().replace(/^```json/, '').replace(/```$/, '').trim();
      setManualText(rawTrimmed);
      if (rawTrimmed.startsWith('{')) {
        try {
          const data = JSON.parse(rawTrimmed);
          if (data.name) setFio(data.name);
          if (data.passport) setPassport(data.passport);
          const newRows = (data.records || []).map((rec: any, idx: number) => {
            const article = String(rec.article).trim();
            const special = fuzzyMatchSpecial(normKey(article));
            return {
              id: `r-${rowSeqRef.current + idx}`,
              code: special ? special.display : article,
              date: normalizeDateStr(rec.date),
              time: rec.time,
              tyazhest: special ? special.tyazhest : (severityDict[normKey(article)] || 'medium')
            };
          });
          rowSeqRef.current += newRows.length;
          setRows(newRows);
          notifyToast(`Извлечено статей: ${newRows.length}`, 'success');
        } catch (e) {
          console.error(e);
        }
      } else {
        parseTextToRows(rawTrimmed);
      }
    }
    setIsAnalyzing(false);
  };

  const handleAddManualRow = useCallback(() => {
    const now = new Date();
    const id = `r-${rowSeqRef.current++}`;
    setRows(prev => [...prev, {
      id,
      code: '',
      date: `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`,
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      tyazhest: 'medium'
    }]);
  }, []);

  const handleQuickAddArticle = useCallback((preset: { code: string; label: string; ty: string }) => {
    const now = new Date();
    const id = `r-${rowSeqRef.current++}`;
    setRows(prev => [...prev, {
      id,
      code: SPECIAL_ENTRIES[preset.code]?.display || preset.code,
      date: `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`,
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      tyazhest: preset.ty
    }]);
  }, []);

  const handleRemoveRow = useCallback((id: string) => {
    setRows(prev => {
      const target = prev.find(r => r.id === id);
      if (target) {
        notifyToastWithUndo(`Статья ${target.code || 'без номера'} удалена`, () => {
          setRows(curr => [...curr, target]);
        });
      }
      return prev.filter(r => r.id !== id);
    });
  }, [notifyToastWithUndo]);

  const setRowTimeToNow = useCallback((id: string) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dateStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
    setRows(prev => prev.map(r => r.id === id ? { ...r, time: timeStr, date: r.date || dateStr } : r));
    notifyToast('Установлено текущее время', 'info');
  }, [notifyToast]);

  const handleUpdateRow = useCallback((id: string, field: keyof PardonArticleRow, value: string) => {
    setRows(prev => prev.map(r => {
      if (r.id !== id) return r;
      const updated = { ...r, [field]: value };
      if (field === 'code') {
        const special = fuzzyMatchSpecial(normKey(value));
        if (special) {
          updated.code = special.display;
          updated.tyazhest = special.tyazhest;
        } else {
          updated.tyazhest = severityDict[normKey(value)] || updated.tyazhest;
        }
      }
      return updated;
    }));
  }, [severityDict]);

  const handlePromptResetDailyDebt = () => {
    const debtVal = Number(previousDebt) || 0;
    if (debtVal <= 0) {
      notifyToast('Суточный долг уже $0', 'info');
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: 'Сбросить суточный долг?',
      description: `Накопленный долг в размере $${debtVal.toLocaleString('ru-RU')} будет сброшен в $0.`,
      confirmText: 'Сбросить в $0',
      variant: 'warning',
      badge: `Текущий долг: $${debtVal.toLocaleString('ru-RU')}`,
      onConfirm: () => {
        setPreviousDebt('0');
        try { localStorage.setItem('pardon_daily_accumulated_debt', '0'); } catch {}
        setConfirmModal(null);
        notifyToast('Суточный долг обнулён', 'info');
      }
    });
  };

  const handlePromptResetAll = () => {
    const debtVal = Number(previousDebt) || 0;
    if (!fio && !passport && rows.length === 0 && !imagePreview && debtVal === 0) {
      notifyToast('Форма уже пуста', 'info');
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: 'Очистить форму?',
      description: 'Все введённые данные гражданина, прикреплённый снимок, статьи и суточный долг будут сброшены.',
      confirmText: 'Очистить форму',
      variant: 'warning',
      badge: `${rows.length} статей · долг $${debtVal.toLocaleString('ru-RU')}`,
      onConfirm: () => {
        setFio('');
        setPassport('');
        setRows([]);
        setImagePreview(null);
        setUploadedFileName('');
        setUploadedBase64(null);
        setManualText('');
        setPreviousDebt('0');
        try { localStorage.setItem('pardon_daily_accumulated_debt', '0'); } catch {}
        setConfirmModal(null);
        notifyToast('Форма и суточный долг очищены', 'info');
      }
    });
  };

  // Calculations
  const { rowCalculations, rawSum } = useMemo(() => {
    let sum = 0;
    const calcs = rows.map(row => {
      let price = 0;
      let statusText = 'учтено';
      let isBlocked = false;

      if (row.tyazhest && PRICES[row.tyazhest]) {
        price = PRICES[row.tyazhest];
        if (WAIT_REQUIRED[row.tyazhest]) {
          const hrs = hoursSince(row.date, row.time);
          if (hrs === null) {
            statusText = 'нет даты';
            isBlocked = true;
            price = 0;
          } else if (hrs < 0) {
            statusText = 'будущая дата';
            isBlocked = true;
            price = 0;
          } else if (hrs < 24) {
            const waitHrs = Math.max(1, Math.ceil(24 - hrs));
            statusText = `ждать ${waitHrs}ч`;
            isBlocked = true;
            price = 0;
          }
        }
      } else {
        statusText = 'тяжесть?';
        isBlocked = true;
        price = 0;
      }

      if (!isBlocked) sum += price;
      return { ...row, price, statusText, isBlocked };
    });
    return { rowCalculations: calcs, rawSum: sum };
  }, [rows]);

  const activeRowsCount = useMemo(() => rowCalculations.filter(r => !r.isBlocked).length, [rowCalculations]);
  const prevDebtNum = useMemo(() => Math.max(0, Number(previousDebt) || 0), [previousDebt]);
  const finalSum = useMemo(() => Math.min(rawSum, TOTAL_CAP), [rawSum]);
  const totalDailyDebt = useMemo(() => prevDebtNum + finalSum, [prevDebtNum, finalSum]);
  const treasurySum = useMemo(() => Math.round(totalDailyDebt * 0.80), [totalDailyDebt]);
  const selfSum = useMemo(() => totalDailyDebt - treasurySum, [totalDailyDebt, treasurySum]);

  const reportText = useMemo(() => {
    return `Имя Фамилия | Номер паспорта: ${fio.trim() || '—'} | ${passport.trim() || '—'}
Сумма помилования: ${finalSum.toLocaleString('ru-RU')}$
Общая сумма за сутки долга: ${totalDailyDebt.toLocaleString('ru-RU')}$
Вид снятия судимости: Помилование`;
  }, [fio, passport, finalSum, totalDailyDebt]);

  const totalTreasuryAll = useMemo(() => treasuryEntries.reduce((sum, e) => sum + (e.amount || 0), 0), [treasuryEntries]);
  const treasuryAmount80 = useMemo(() => Math.round(totalTreasuryAll * 0.80), [totalTreasuryAll]);
  const treasuryAmount20 = useMemo(() => Math.round(totalTreasuryAll * 0.20), [totalTreasuryAll]);

  const treasuryDateString = useMemo(() => {
    const dates = Array.from(new Set(treasuryEntries.map(e => e.date))).sort();
    return dates.length > 0 ? `${dates[0]} - ${dates[dates.length - 1]}` : '';
  }, [treasuryEntries]);

  const treasuryReportText = useMemo(() => {
    return `Помилований на ${totalTreasuryAll.toLocaleString('ru-RU').replace(/\s/g, '.')}$ | ${treasuryDateString}\nНа казне ${treasuryAmount80.toLocaleString('ru-RU').replace(/\s/g, '.')}$`;
  }, [totalTreasuryAll, treasuryDateString, treasuryAmount80]);

  const handleCopyReportAndRecord = async () => {
    const ok = await copyToClipboard(reportText);
    if (!ok) {
      setTextCopyModal({ isOpen: true, title: 'Готовый отчёт', text: reportText });
      return;
    }

    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2200);

    if (finalSum > 0) {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      setTreasuryEntries(prev => [{
        id: Date.now().toString(),
        citizenName: fio.trim() || 'Неизвестный',
        amount: finalSum,
        date: `${dd}.${mm}.${now.getFullYear()}`
      }, ...prev]);
    }

    const newAccumulated = totalDailyDebt.toString();
    setPreviousDebt(newAccumulated);
    try { localStorage.setItem('pardon_daily_accumulated_debt', newAccumulated); } catch {}

    setFio('');
    setPassport('');
    setRows([]);
    setImagePreview(null);
    setUploadedFileName('');
    setUploadedBase64(null);
    setManualText('');

    notifyToast('Отчёт скопирован и занесён в казну', 'success');
  };

  const handleCopyOnlyText = async () => {
    const ok = await copyToClipboard(reportText);
    if (ok) notifyToast('Текст отчёта скопирован', 'success');
    else setTextCopyModal({ isOpen: true, title: 'Готовый отчёт', text: reportText });
  };

  const handleCopyTreasuryReport = async () => {
    const ok = await copyToClipboard(treasuryReportText);
    if (ok) notifyToast('Отчёт для казны скопирован', 'success');
    else setTextCopyModal({ isOpen: true, title: 'Отчёт для казны', text: treasuryReportText });
  };

  const handlePromptClearTreasury = () => {
    if (treasuryEntries.length === 0) {
      notifyToast('Реестр казны уже пуст', 'info');
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: 'Очистить реестр казны?',
      description: `Будут удалены все ${treasuryEntries.length} записей на общую сумму $${totalTreasuryAll.toLocaleString('ru-RU')}.`,
      confirmText: 'Очистить казну',
      variant: 'danger',
      badge: `${treasuryEntries.length} записей ($${totalTreasuryAll.toLocaleString('ru-RU')})`,
      onConfirm: () => {
        setTreasuryEntries([]);
        setConfirmModal(null);
        notifyToast('Реестр казны очищён', 'info');
      }
    });
  };

  const handleRemoveTreasuryEntry = useCallback((id: string) => {
    setTreasuryEntries(prev => {
      const target = prev.find(e => e.id === id);
      if (target) {
        notifyToastWithUndo(`Запись «${target.citizenName}» удалена`, () => {
          setTreasuryEntries(curr => [target, ...curr]);
        });
      }
      return prev.filter(e => e.id !== id);
    });
  }, [notifyToastWithUndo]);

  return (
    <div className="w-full space-y-4 pb-10">
      {/* GLOBAL DRAG OVERLAY */}
      {isGlobalDragging && (
        <div className="animate-wb-fade fixed inset-0 z-[9999] bg-[#0B0C0E]/92 flex flex-col items-center justify-center p-8 border-2 border-dashed border-emerald-500/70 m-4 rounded-2xl pointer-events-none">
          <Upload className="w-10 h-10 text-emerald-400 mb-3" />
          <p className="text-lg font-semibold text-zinc-100">Отпустите снимок базы данных</p>
          <p className="text-xs text-zinc-400 mt-1">Скриншот будет подготовлен к распознаванию</p>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          key={toast.id}
          className="animate-wb-toast fixed top-4 left-1/2 z-[99990] flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#16181D] border border-white/[0.12] shadow-xl shadow-black/60 text-xs font-medium text-zinc-100"
        >
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {toast.type === 'error' && <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4 h-4 text-zinc-400 shrink-0" />}
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={toast.action.onClick}
              className="ml-1.5 px-2 py-0.5 rounded bg-white/[0.08] hover:bg-white/[0.14] text-emerald-400 font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              <span>{toast.action.label}</span>
            </button>
          )}
        </div>
      )}

      {/* CONFIRM MODAL */}
      {confirmModal && (
        <InAppConfirmModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          description={confirmModal.description}
          confirmText={confirmModal.confirmText}
          cancelText={confirmModal.cancelText}
          variant={confirmModal.variant}
          badge={confirmModal.badge}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      {/* TEXT COPY FALLBACK MODAL */}
      {textCopyModal?.isOpen && (
        <div className="fixed inset-0 z-[99995] flex items-center justify-center p-4">
          <div onClick={() => setTextCopyModal(null)} className="animate-wb-fade fixed inset-0 bg-black/75" />
          <div className="animate-wb-pop relative w-full max-w-lg bg-[#121417] border border-white/[0.1] rounded-xl p-5 shadow-2xl z-10 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-100">{textCopyModal.title}</h3>
              <button
                type="button"
                onClick={() => setTextCopyModal(null)}
                className="text-zinc-500 hover:text-zinc-200 p-1 cursor-pointer"
                aria-label="Закрыть"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              readOnly
              rows={5}
              value={textCopyModal.text}
              onClick={e => (e.target as HTMLTextAreaElement).select()}
              className="w-full wb-input p-3 font-mono text-xs text-zinc-200 resize-none select-all"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTextCopyModal(null)}
                className="wb-btn-ghost px-3.5 py-1.5 text-xs font-medium"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      <SettingsModal
        isOpen={isSettingsOpen}
        apiKey={apiKey}
        onApiKeyChange={val => {
          setApiKey(val);
          try { localStorage.setItem('groq_api_key', val.trim()); } catch {}
        }}
        manualText={manualText}
        onManualTextChange={setManualText}
        onParseManualText={() => {
          parseTextToRows(manualText);
          setIsSettingsOpen(false);
        }}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* COMPACT WORKBENCH HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#121417] border border-white/[0.1] flex items-center justify-center text-emerald-400">
              <Scale className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <span className="text-sm font-semibold text-zinc-100 tracking-tight block">SA-GOV</span>
              <span className="text-[11px] text-zinc-500 block">Реестр помилований</span>
            </div>
          </div>

          <nav className="flex items-center p-0.5 rounded-lg bg-[#121417] border border-white/[0.08] text-xs font-medium">
            <button
              type="button"
              onClick={() => setMainTab('calculator')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors duration-100 cursor-pointer ${
                mainTab === 'calculator'
                  ? 'bg-[#1E2128] text-zinc-100 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>Оформление</span>
            </button>

            <button
              type="button"
              onClick={() => setMainTab('treasury')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors duration-100 cursor-pointer ${
                mainTab === 'treasury'
                  ? 'bg-[#1E2128] text-zinc-100 font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 text-zinc-400" />
              <span>Реестр казны</span>
              {treasuryEntries.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 text-[11px] font-mono tabular-nums">
                  {treasuryEntries.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="wb-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Настройки</span>
          </button>

          <button
            type="button"
            onClick={handlePromptResetAll}
            className="wb-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium hover:text-rose-400"
            title="Очистить форму"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Очистить</span>
          </button>
        </div>
      </header>

      {/* TAB 1: CALCULATOR WORKBENCH */}
      {mainTab === 'calculator' && (
        <div className="space-y-4">
          {/* TOP SPLIT: DOSSIER (7) & FINANCIAL SUMMARY (5) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* LEFT: CITIZEN DOSSIER + CTRL+V OCR */}
            <section className="lg:col-span-7 wb-surface p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-100">Досье гражданина</h2>
                  <span className="text-xs text-zinc-500">Вставка скриншота по Ctrl+V</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-5">
                    <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                      Имя Фамилия
                    </label>
                    <input
                      type="text"
                      placeholder="Danek_Fillin"
                      value={fio}
                      onChange={e => setFio(e.target.value)}
                      className="w-full wb-input px-3 py-2 text-sm font-medium"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="text-xs font-medium text-zinc-400 block mb-1.5">
                      Номер паспорта
                    </label>
                    <input
                      type="text"
                      placeholder="601226"
                      value={passport}
                      onChange={e => setPassport(e.target.value)}
                      className="w-full wb-input px-3 py-2 text-sm font-mono font-medium tabular-nums"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-zinc-400 block">
                        Суточный долг
                      </label>
                      <button
                        type="button"
                        onClick={handlePromptResetDailyDebt}
                        className="text-[11px] font-medium text-zinc-500 hover:text-emerald-400 cursor-pointer transition-colors"
                      >
                        Сброс
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={previousDebt}
                      onChange={e => setPreviousDebt(e.target.value)}
                      className="w-full wb-input px-3 py-2 text-sm font-mono font-medium tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* OCR Drop / Action Strip */}
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={e => e.target.files?.[0] && handleImageFile(e.target.files[0])}
                />

                {!imagePreview ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-dashed border-white/[0.12] hover:border-emerald-500/50 bg-[#0B0C0E] flex items-center justify-between cursor-pointer transition-colors group text-left"
                  >
                    <span className="flex items-center gap-2.5 text-xs sm:text-[13px] text-zinc-400 group-hover:text-zinc-200 transition-colors">
                      <Upload className="w-4 h-4 text-zinc-500 group-hover:text-emerald-400 transition-colors shrink-0" />
                      <span>Загрузить или вставить скриншот database.gov</span>
                    </span>
                    <kbd className="text-[11px] font-mono text-zinc-500 px-1.5 py-0.5 rounded bg-[#121417] border border-white/[0.08]">
                      Ctrl+V
                    </kbd>
                  </button>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.04] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-xs font-medium text-zinc-200 truncate max-w-[200px]">
                          {uploadedFileName || 'Скриншот прикреплён'}
                        </span>
                        <button
                          type="button"
                          onClick={handleClearImage}
                          className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer transition-colors"
                          title="Удалить снимок"
                          aria-label="Удалить снимок"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center p-0.5 rounded-md bg-[#0B0C0E] border border-white/[0.08] text-[11px] font-medium">
                          <button
                            type="button"
                            onClick={() => setCurrentMethod('tesseract')}
                            className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                              currentMethod === 'tesseract' ? 'bg-[#1E2128] text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            OCR
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurrentMethod('groq')}
                            className={`px-2 py-1 rounded cursor-pointer flex items-center gap-1 transition-colors ${
                              currentMethod === 'groq' ? 'bg-[#1E2128] text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>AI Vision</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleAnalyzeImage}
                          disabled={isAnalyzing}
                          className="wb-btn-primary px-3 py-1.5 text-xs flex items-center gap-1.5"
                        >
                          {isAnalyzing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                          <span>{isAnalyzing ? `${Math.round(ocrProgress)}%` : 'Распознать'}</span>
                        </button>
                      </div>
                    </div>

                    {isAnalyzing && (
                      <div className="w-full bg-[#0B0C0E] rounded-full h-1 overflow-hidden">
                        <div
                          className="bg-emerald-400 h-full transition-all duration-100"
                          style={{ width: `${ocrProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT: FINANCIAL SUMMARY & PRIMARY CTA */}
            <section className="lg:col-span-5 wb-surface p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-400">К оплате</span>
                  <span className="text-xs font-mono text-zinc-500 tabular-nums">
                    {activeRowsCount} активных
                  </span>
                </div>

                <div className="flex items-baseline gap-3 flex-wrap">
                  <div className="text-3xl sm:text-4xl font-semibold font-mono tracking-tight text-zinc-100 tabular-nums">
                    ${finalSum.toLocaleString('ru-RU')}
                  </div>
                  {rawSum > TOTAL_CAP && (
                    <span className="text-xs font-medium text-amber-400">
                      Лимит $170k (без лимита: ${rawSum.toLocaleString('ru-RU')})
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-white/[0.08] space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400">В казну (80%)</span>
                    <span className="font-mono font-medium text-emerald-400 tabular-nums">
                      ${treasurySum.toLocaleString('ru-RU')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400">Сотруднику (20%)</span>
                    <span className="font-mono font-medium text-zinc-200 tabular-nums">
                      ${selfSum.toLocaleString('ru-RU')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400">Суточный долг смены</span>
                    <span className="font-mono font-medium text-zinc-200 tabular-nums">
                      ${totalDailyDebt.toLocaleString('ru-RU')}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyReportAndRecord}
                className="wb-btn-primary w-full py-2.5 px-4 flex items-center justify-center gap-2 text-[13px]"
              >
                {copiedReport ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>Отчёт скопирован и внесён в казну</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Скопировать отчёт и внести в казну</span>
                  </>
                )}
              </button>
            </section>
          </div>

          {/* BOTTOM: ARTICLES LEDGER */}
          <section className="wb-surface overflow-hidden">
            <div className="p-4 sm:px-5 sm:py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-semibold text-zinc-100">Статьи и судимости</h2>
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  {rowCalculations.length}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowReportBox(prev => !prev)}
                  className="wb-btn-ghost px-3 py-1.5 text-xs font-medium flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{showReportBox ? 'Скрыть рапорт' : 'Рапорт для базы'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddManualRow}
                  className="wb-btn-ghost px-3 py-1.5 text-xs font-medium text-emerald-400 border-emerald-500/30 hover:border-emerald-500/50 hover:bg-emerald-500/10 flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Добавить статью</span>
                </button>
              </div>
            </div>

            {/* Collapsible Report Preview */}
            {showReportBox && (
              <div className="animate-wb-fade px-4 sm:px-5 py-3.5 bg-[#0B0C0E] border-b border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">Готовый рапорт для database.gov</span>
                  <button
                    type="button"
                    onClick={handleCopyOnlyText}
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Копировать текст</span>
                  </button>
                </div>
                <div className="font-mono text-xs text-zinc-300 whitespace-pre-line select-all leading-relaxed">
                  {reportText}
                </div>
              </div>
            )}

            {/* Quick Presets Strip */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-white/[0.06] flex flex-wrap items-center gap-1.5 bg-[#0E1013]">
              <span className="text-xs text-zinc-500 mr-1">Частые:</span>
              {QUICK_ARTICLES.map(preset => (
                <button
                  key={preset.code}
                  type="button"
                  onClick={() => handleQuickAddArticle(preset)}
                  className="px-2.5 py-1 rounded-md bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.14] text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer active:scale-[0.97] flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-emerald-400" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            {/* Articles Table */}
            <div className="overflow-x-auto scrollbar-hide">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-zinc-500 text-xs font-medium">
                    <th className="py-2.5 pl-3 pr-1 w-9"></th>
                    <th className="py-2.5 px-2 w-36">Статья</th>
                    <th className="py-2.5 px-2 w-32">Дата</th>
                    <th className="py-2.5 px-2 w-32">Время</th>
                    <th className="py-2.5 px-2 min-w-[210px]">Тяжесть</th>
                    <th className="py-2.5 px-3 text-right w-32">Пошлина</th>
                    <th className="py-2.5 pl-2 pr-4 text-right w-32">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {rowCalculations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-500 text-sm">
                        <FileSearch className="w-6 h-6 mx-auto text-zinc-600 mb-2" />
                        <p className="text-zinc-300 font-medium">Статьи ещё не добавлены</p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Нажмите быструю кнопку выше или вставьте скриншот (Ctrl+V)
                        </p>
                      </td>
                    </tr>
                  ) : (
                    rowCalculations.map(row => (
                      <ArticleRow
                        key={row.id}
                        row={row}
                        onUpdate={handleUpdateRow}
                        onSetNow={setRowTimeToNow}
                        onRemove={handleRemoveRow}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: TREASURY LEDGER */}
      {mainTab === 'treasury' && (
        <TreasuryView
          entries={treasuryEntries}
          totalAll={totalTreasuryAll}
          amount80={treasuryAmount80}
          amount20={treasuryAmount20}
          reportText={treasuryReportText}
          onCopyReport={handleCopyTreasuryReport}
          onClearAll={handlePromptClearTreasury}
          onRemoveEntry={handleRemoveTreasuryEntry}
        />
      )}
    </div>
  );
}
