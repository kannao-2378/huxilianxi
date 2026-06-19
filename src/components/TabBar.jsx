export default function Sidebar({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'timer', label: '计时', icon: '⏱️' },
    { id: 'history', label: '历史', icon: '📊' },
    { id: 'settings', label: '设置', icon: '⚙️' }
  ];

  return (
    <div className="fixed left-0 top-0 bottom-0 w-20 bg-[#1a1a2e] border-r border-[#2d2d4a] flex flex-col items-center py-6 z-50">
      <div className="flex flex-col gap-6">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center gap-1 px-3 py-3 rounded-lg transition-all ${
              activeTab === tab.id 
                ? 'text-[#6c63ff] bg-[#6c63ff15] scale-110' 
                : 'text-[#8888aa] hover:text-[#e0e0f0] hover:bg-[#252540]'
            }`}
          >
            <span className="text-2xl">{tab.icon}</span>
            <span className="text-xs font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
