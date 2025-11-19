import React, { useState, useCallback, useEffect, useRef } from 'react';
import { SoundParams, WaveType, HistoryItem } from './types';
import { DEFAULT_PARAMS, PRESETS } from './constants';
import { playSpeech, playPreview, downloadAudio } from './services/audioEngine';
import { generateParamsFromDescription } from './services/geminiService';
import { Visualizer } from './components/Visualizer';
import { ControlSlider } from './components/ControlSlider';
import { AlertCircle, Wand2, Play, Volume2, RotateCcw, Save, Download, History, Trash2, Music, FileJson, Upload, Volume1, VolumeX } from 'lucide-react';

const SUGGESTION_PROMPTS = [
  "巨大機器人",
  "可愛史萊姆",
  "雷射槍發射",
  "獲得金幣",
  "遊戲結束",
  "受傷",
  "跳躍音效",
  "外星人通訊"
];

const App: React.FC = () => {
  const [params, setParams] = useState<SoundParams>(DEFAULT_PARAMS);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [masterVolume, setMasterVolume] = useState(0.8);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Load history from localStorage on mount
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('bitspeak_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('bitspeak_history', JSON.stringify(history));
  }, [history]);

  const handleParamChange = useCallback((key: keyof SoundParams, value: number | string) => {
    setParams((prev) => {
      const newParams = { ...prev, [key]: value };
      return newParams;
    });
  }, []);

  const addToHistory = (newParams: SoundParams, name: string, source: 'AI' | 'MANUAL') => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      name,
      params: newParams,
      source
    };
    setHistory(prev => [newItem, ...prev].slice(0, 20)); // Keep last 20 items
  };

  const handlePlay = () => {
    playSpeech(params, masterVolume);
  };

  const handlePreviewTone = () => {
    playPreview(params, masterVolume);
  };

  const handleDownload = async () => {
    setStatusMessage('正在渲染音訊...');
    await downloadAudio(params, masterVolume);
    setStatusMessage('下載已開始！');
    setTimeout(() => setStatusMessage(''), 2000);
  };

  const handleManualSave = () => {
    const name = prompt || `自訂音效 ${new Date().toLocaleTimeString('zh-TW', {hour: '2-digit', minute:'2-digit'})}`;
    addToHistory(params, name, 'MANUAL');
    setStatusMessage('已儲存至歷史紀錄');
    setTimeout(() => setStatusMessage(''), 2000);
  };

  const handleDeleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const handleExportSettings = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(params, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "bitspeak_settings.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    setStatusMessage('設定檔已匯出');
    setTimeout(() => setStatusMessage(''), 2000);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileObj = event.target.files && event.target.files[0];
    if (!fileObj) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        // Basic validation could be added here
        if (json.frequency && json.waveType) {
           setParams(json);
           setStatusMessage('設定已載入！');
           addToHistory(json, `匯入設定 (${fileObj.name})`, 'MANUAL');
        } else {
           setStatusMessage('無效的設定檔格式');
        }
      } catch (error) {
        setStatusMessage('讀取檔案失敗');
      }
      setTimeout(() => setStatusMessage(''), 2000);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(fileObj);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    setStatusMessage('正在諮詢 8-bit 之靈...');
    
    const generatedParams = await generateParamsFromDescription(prompt);
    
    if (generatedParams) {
      setParams(generatedParams);
      addToHistory(generatedParams, prompt, 'AI');
      setStatusMessage('參數已生成！');
      // Auto play on generation success
      setTimeout(() => playSpeech(generatedParams, masterVolume), 200);
    } else {
      setStatusMessage('生成失敗，請嘗試不同的描述。');
    }
    
    setIsGenerating(false);
    // Clear status after 3 seconds
    setTimeout(() => setStatusMessage(''), 3000);
  };

  return (
    <div className="min-h-screen w-full p-4 md:p-8 flex flex-col items-center">
      
      {/* Header */}
      <header className="w-full max-w-6xl mb-8 flex flex-col md:flex-row items-center justify-between gap-6 border-b-2 border-retro-panel pb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-retro-accent rounded shadow-[0_0_15px_rgba(255,0,77,0.6)] flex items-center justify-center shrink-0">
             <Music className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-retro-text tracking-tighter leading-none">
              <span className="text-retro-accent">BIT</span>SPEAK
            </h1>
            <p className="text-retro-dim text-xs font-bold tracking-widest mt-1">8-BIT SYNTHESIZER</p>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-6 w-full md:w-auto">
           {/* Master Volume */}
           <div className="flex items-center gap-2 bg-retro-panel px-4 py-2 rounded-full border border-retro-dim/30">
              {masterVolume === 0 ? <VolumeX className="w-4 h-4 text-retro-dim" /> : <Volume1 className="w-4 h-4 text-retro-secondary" />}
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={masterVolume} 
                onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                className="w-24 md:w-32 accent-retro-secondary h-1.5 bg-retro-input rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-xs text-retro-dim font-mono w-8 text-right">{Math.round(masterVolume * 100)}%</span>
           </div>

           <p className="text-retro-dim text-sm max-w-xs text-center md:text-right leading-relaxed hidden lg:block">
            專為遊戲開發者與復古愛好者設計。<br/>
            使用 AI 描述或手動控制來創造獨特音效。
          </p>
        </div>
      </header>

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: AI, Visualizer, History */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* AI Input Section */}
          <div className="bg-retro-panel p-6 rounded-xl shadow-xl border-l-4 border-retro-accent relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-20 h-20 bg-retro-accent/10 rounded-full blur-xl pointer-events-none"></div>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2 relative z-10">
              <Wand2 className="w-5 h-5 text-retro-accent" />
              AI 生成器
            </h2>
            <div className="flex flex-col gap-3 relative z-10">
              <textarea 
                className="w-full bg-retro-input text-white p-3 rounded border border-retro-dim focus:border-retro-accent outline-none resize-none h-20 text-sm shadow-inner placeholder-retro-dim/50"
                placeholder="輸入描述，例如：「一個巨大的憤怒機器人」、「膽小的幽靈」..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGenerate();
                  }
                }}
              />
              
              {/* Suggestion Chips */}
              <div className="flex flex-wrap gap-2 mb-1">
                {SUGGESTION_PROMPTS.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setPrompt(suggestion)}
                    className="text-[10px] bg-retro-dim/20 text-retro-dim hover:text-white hover:bg-retro-dim/40 px-2 py-1 rounded transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <button 
                onClick={handleGenerate}
                disabled={isGenerating || !prompt}
                className={`w-full py-2 px-4 rounded font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2
                  ${isGenerating 
                    ? 'bg-retro-dim cursor-wait opacity-50' 
                    : 'bg-retro-accent hover:bg-pink-600 text-white shadow-[0_0_15px_rgba(255,0,77,0.4)] hover:shadow-[0_0_20px_rgba(255,0,77,0.6)] hover:-translate-y-0.5 active:translate-y-0'
                  }`}
              >
                {isGenerating ? '處理中...' : '生成語音'}
              </button>
              {statusMessage && (
                <div className="text-xs text-retro-secondary mt-1 animate-pulse text-center font-bold min-h-[1.5em]">
                  {statusMessage}
                </div>
              )}
            </div>
          </div>

          {/* Visualizer */}
          <Visualizer />

          {/* Main Actions */}
          <div className="bg-retro-panel p-6 rounded-xl shadow-xl flex flex-col gap-3">
            <button 
              onClick={handlePlay}
              className="w-full py-4 bg-retro-secondary text-retro-bg font-bold text-xl rounded shadow-[0_0_20px_rgba(0,231,86,0.4)] hover:bg-green-400 hover:shadow-[0_0_30px_rgba(0,231,86,0.6)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-3"
            >
              <Play className="fill-current w-6 h-6" />
              測試說話 (Speak)
            </button>
            
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={handlePreviewTone}
                className="w-full py-2 bg-retro-dim/20 text-retro-dim hover:text-white font-bold rounded border border-retro-dim/30 hover:border-white transition-all flex items-center justify-center gap-2 text-sm hover:bg-retro-dim/40"
              >
                <Volume2 className="w-4 h-4" />
                預覽單音
              </button>
              <button 
                onClick={handleDownload}
                className="w-full py-2 bg-blue-600/20 text-blue-300 hover:text-white hover:bg-blue-600 font-bold rounded border border-blue-500/30 hover:border-blue-500 transition-all flex items-center justify-center gap-2 text-sm hover:shadow-[0_0_15px_rgba(37,99,235,0.4)]"
              >
                <Download className="w-4 h-4" />
                下載 WAV
              </button>
            </div>

            {/* Import / Export / Save */}
            <div className="grid grid-cols-3 gap-2 mt-2 border-t border-white/10 pt-3">
               <button 
                onClick={handleManualSave}
                className="py-2 bg-retro-input text-retro-dim hover:text-retro-accent font-bold rounded border border-retro-dim/30 hover:border-retro-accent transition-colors flex flex-col items-center justify-center gap-1 text-[10px] uppercase"
                title="儲存至歷史紀錄"
              >
                <Save className="w-4 h-4" />
                儲存
              </button>
              <button 
                onClick={handleExportSettings}
                className="py-2 bg-retro-input text-retro-dim hover:text-retro-text font-bold rounded border border-retro-dim/30 hover:border-retro-text transition-colors flex flex-col items-center justify-center gap-1 text-[10px] uppercase"
                title="匯出 JSON 設定檔"
              >
                <FileJson className="w-4 h-4" />
                匯出
              </button>
              <button 
                onClick={handleImportClick}
                className="py-2 bg-retro-input text-retro-dim hover:text-retro-text font-bold rounded border border-retro-dim/30 hover:border-retro-text transition-colors flex flex-col items-center justify-center gap-1 text-[10px] uppercase"
                title="匯入 JSON 設定檔"
              >
                <Upload className="w-4 h-4" />
                匯入
              </button>
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleImportFile}
                accept=".json"
                className="hidden"
              />
            </div>
          </div>

           {/* Presets */}
           <div className="grid grid-cols-2 gap-2">
            {PRESETS.map(p => (
              <button
                key={p.name}
                onClick={() => setParams(p.params)}
                className="p-2 text-xs bg-retro-panel border border-retro-dim/30 rounded hover:border-retro-secondary text-retro-dim hover:text-retro-secondary transition-all hover:bg-retro-dim/10"
              >
                {p.name}
              </button>
            ))}
          </div>

          {/* History Section */}
          <div className="bg-retro-panel p-4 rounded-xl shadow-xl flex flex-col max-h-80 border-t border-white/5">
            <h2 className="text-sm font-bold text-retro-dim mb-3 flex items-center gap-2 uppercase tracking-wider border-b border-retro-dim/20 pb-2">
              <History className="w-4 h-4" />
              歷史紀錄 (History)
            </h2>
            <div className="overflow-y-auto flex-1 pr-1 space-y-2 custom-scrollbar">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-retro-dim/30 gap-2">
                  <Save className="w-6 h-6 mb-1 opacity-50" />
                  <p className="text-xs italic">尚未有紀錄...</p>
                  <p className="text-[10px]">生成或儲存的音效會出現在這裡</p>
                </div>
              ) : (
                history.map((item) => (
                  <div 
                    key={item.id}
                    onClick={() => setParams(item.params)}
                    className="group relative p-3 bg-retro-input rounded border border-retro-dim/20 hover:border-retro-secondary cursor-pointer transition-all hover:shadow-md"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-retro-text font-bold truncate pr-4 flex items-center gap-1">
                           {item.source === 'AI' && <span className="text-[10px] bg-retro-accent text-white px-1 rounded">AI</span>}
                           <span className="truncate">{item.name}</span>
                        </div>
                        <div className="text-[10px] text-retro-dim mt-1 font-mono">
                           {new Date(item.timestamp).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <button 
                        onClick={(e) => handleDeleteHistory(item.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-retro-dim hover:text-red-500 p-1 transition-all absolute top-1/2 -translate-y-1/2 right-1 hover:bg-retro-bg rounded"
                        title="刪除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Manual Controls */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="bg-retro-panel p-6 md:p-8 rounded-xl shadow-2xl border-t border-white/5 flex-1">
            <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <div className="w-3 h-3 bg-retro-secondary rounded-full animate-pulse shadow-[0_0_10px_#00e756]"></div>
                手動控制台
              </h2>
              <button 
                onClick={() => setParams(DEFAULT_PARAMS)}
                className="text-xs text-retro-dim hover:text-white flex items-center gap-1 bg-retro-input px-3 py-1.5 rounded border border-retro-dim/30 hover:border-white transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> 重置 (Reset)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
              
              {/* Section: Tone */}
              <div>
                <h3 className="text-retro-accent font-bold uppercase text-sm mb-6 tracking-widest border-b border-retro-accent/20 pb-2 flex justify-between items-end">
                  震盪器 (Oscillator)
                  <span className="text-[10px] text-retro-dim/60 font-mono">TONE GENERATOR</span>
                </h3>
                
                <div className="mb-8">
                  <label className="text-xs uppercase text-retro-dim font-bold tracking-wider mb-2 block">波形 (Wave Shape)</label>
                  <div className="flex rounded-lg overflow-hidden border border-retro-dim/50 bg-retro-input p-1 gap-1">
                    {[WaveType.SQUARE, WaveType.SAWTOOTH, WaveType.TRIANGLE, WaveType.SINE].map((type) => (
                      <button
                        key={type}
                        onClick={() => handleParamChange('waveType', type)}
                        className={`flex-1 py-2 rounded text-[10px] md:text-xs uppercase font-bold transition-all
                          ${params.waveType === type 
                            ? 'bg-retro-secondary text-retro-bg shadow-sm' 
                            : 'text-retro-dim hover:text-white hover:bg-white/5'}`}
                      >
                        {type === 'square' ? '方波' : type === 'sawtooth' ? '鋸齒' : type === 'triangle' ? '三角' : '正弦'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <ControlSlider 
                    label="基礎頻率 (Frequency)" 
                    value={params.frequency} 
                    min={50} max={2000} step={10} unit="Hz"
                    onChange={(v) => handleParamChange('frequency', v)} 
                  />
                  <ControlSlider 
                    label="滑音/變調 (Slide)" 
                    value={params.pitchJump} 
                    min={-600} max={600} step={10} unit="Hz"
                    onChange={(v) => handleParamChange('pitchJump', v)} 
                  />
                  <ControlSlider 
                    label="顫音深度 (Vibrato Depth)" 
                    value={params.vibratoDepth} 
                    min={0} max={100} step={1} 
                    onChange={(v) => handleParamChange('vibratoDepth', v)} 
                  />
                  <ControlSlider 
                    label="顫音速度 (Vibrato Speed)" 
                    value={params.vibratoSpeed} 
                    min={0} max={20} step={0.5} unit="Hz"
                    onChange={(v) => handleParamChange('vibratoSpeed', v)} 
                  />
                </div>
              </div>

              {/* Section: Envelope & Character */}
              <div>
                <h3 className="text-retro-accent font-bold uppercase text-sm mb-6 tracking-widest border-b border-retro-accent/20 pb-2 flex justify-between items-end">
                  包絡與特性 (Envelope)
                  <span className="text-[10px] text-retro-dim/60 font-mono">ADSR & FX</span>
                </h3>
                
                <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                  <ControlSlider 
                    label="起音 (Attack)" 
                    value={params.attack} 
                    min={0.001} max={0.5} step={0.001} unit="s"
                    onChange={(v) => handleParamChange('attack', v)} 
                  />
                  <ControlSlider 
                    label="衰減 (Decay)" 
                    value={params.decay} 
                    min={0.01} max={0.5} step={0.01} unit="s"
                    onChange={(v) => handleParamChange('decay', v)} 
                  />
                  <ControlSlider 
                    label="延音 (Sustain)" 
                    value={params.sustain} 
                    min={0} max={1} step={0.05} 
                    onChange={(v) => handleParamChange('sustain', v)} 
                  />
                  <ControlSlider 
                    label="釋放 (Release)" 
                    value={params.release} 
                    min={0.01} max={0.5} step={0.01} unit="s"
                    onChange={(v) => handleParamChange('release', v)} 
                  />
                </div>

                <div className="mt-8 pt-8 border-t border-white/5 space-y-6">
                  <ControlSlider 
                    label="隨機性 (Randomness)" 
                    value={params.pitchVariance} 
                    min={0} max={300} step={5} unit="Hz"
                    onChange={(v) => handleParamChange('pitchVariance', v)} 
                  />
                  <ControlSlider 
                    label="語速 (Speed)" 
                    value={params.speed} 
                    min={50} max={300} step={5} unit="ms"
                    onChange={(v) => handleParamChange('speed', v)} 
                  />
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 text-retro-dim text-xs opacity-60 flex items-start gap-2 px-2">
             <AlertCircle className="w-4 h-4 shrink-0" />
             <span>
                提示：點擊上方「預覽單音」可聽到未經隨機化的純音調。使用「測試說話」則會加入隨機音高與節奏變化，模擬角色語音。
             </span>
          </div>
        </div>

      </main>
      
      {/* Footer */}
      <footer className="w-full max-w-4xl mt-16 border-t border-retro-dim/20 pt-8 pb-12 flex flex-col items-center gap-4 text-retro-dim/60 text-xs">
        <div className="flex items-center gap-6">
           <span className="hover:text-retro-text transition-colors cursor-default">BitSpeak Web Ver.</span>
           <span className="w-1 h-1 rounded-full bg-retro-dim/40"></span>
           <a href="https://ai.google.dev/" target="_blank" rel="noreferrer" className="hover:text-retro-accent transition-colors flex items-center gap-1">
             Powered by Gemini API
           </a>
        </div>
        <div className="flex items-center gap-2">
          <p>© {new Date().getFullYear()} BitSpeak. 8-bit sounds for the modern web.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;