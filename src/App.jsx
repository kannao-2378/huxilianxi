import { useLocalStorage } from './hooks/useLocalStorage';
import { useApiData, saveSession, updateSession, deleteSession, clearSessions, saveSettings } from './hooks/useApiData';
import TabBar from './components/TabBar';
import TimerPage from './pages/TimerPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';

function App() {
  const [activeTab, setActiveTab] = useLocalStorage('active-tab', 'timer');
  const [sessions, setSessions, sessionsLoaded] = useApiData('sessions', []);
  const [settings, setSettings, settingsLoaded] = useApiData('settings', {
    apiKey: '',
    prompt: `你是一位专业的呼吸分析顾问。以下是用户的呼吸记录数据，请进行全面分析：

{breath_data}

请从以下维度进行分析：
1. 呼吸状态评估（放松程度、冥想深度）
2. 呼吸模式分析（频率、吸呼比、规律性）
3. 改善建议（针对性的呼吸练习建议）

请用简洁易懂的中文回复。`
  });

  const handleSaveSession = async (session) => {
    const saved = await saveSession(session);
    setSessions([...sessions, saved]);
  };

  const handleUpdateSession = async (sessionId, updates) => {
    const updated = await updateSession(sessionId, updates);
    setSessions(sessions.map(s => s.id === sessionId ? updated : s));
  };

  const handleDeleteSession = async (sessionId) => {
    await deleteSession(sessionId);
    setSessions(sessions.filter(s => s.id !== sessionId));
  };

  const handleSaveSettings = async (newSettings) => {
    const saved = await saveSettings(newSettings);
    setSettings(saved);
  };

  const handleClearSessions = async () => {
    await clearSessions();
    setSessions([]);
  };

  if (!sessionsLoaded || !settingsLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#e0e0f0] text-lg">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 ml-20">
        {activeTab === 'timer' && (
          <TimerPage onSaveSession={handleSaveSession} />
        )}
        {activeTab === 'history' && (
          <HistoryPage 
            sessions={sessions} 
            settings={settings}
            onUpdateSession={handleUpdateSession}
            onDeleteSession={handleDeleteSession}
            onClearAll={handleClearSessions}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsPage 
            settings={settings}
            sessions={sessions}
            onSaveSettings={handleSaveSettings}
            onClearSessions={handleClearSessions}
          />
        )}
      </div>
    </div>
  );
}

export default App;
