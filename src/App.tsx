import { useEffect } from 'react';
import { listenBotEvents } from './engine/bridge';
import { useAppStore } from './store/useAppStore';
import { Titlebar } from './components/Titlebar';
import { CharacterView } from './components/CharacterView';
import { CanvasView } from './components/CanvasView';
import { AiMcpView } from './components/AiMcpView';
import { DeployView } from './components/DeployView';
import { SimulatorPane } from './components/SimulatorPane';
import { AiCoBuilderModal } from './components/AiCoBuilderModal';

export function App() {
  const activeTab = useAppStore((s) => s.activeTab);
  const simulatorOpen = useAppStore((s) => s.simulatorOpen);
  const initFromStorage = useAppStore((s) => s.initFromStorage);
  const setBotStatus = useAppStore((s) => s.setBotStatus);
  const addLog = useAppStore((s) => s.addLog);

  useEffect(() => {
    initFromStorage();
    const onFocus = () => initFromStorage();
    window.addEventListener('focus', onFocus);

    let unlisten: (() => void) | undefined;
    listenBotEvents((ev) => {
      if (ev.type === 'ready') {
        setBotStatus('running', ev.botTag ?? null);
        addLog('success', ev.message);
      } else if (ev.type === 'stopped') {
        setBotStatus('stopped', null);
        addLog('info', ev.message);
      } else if (ev.type === 'error') {
        setBotStatus('error');
        addLog('error', ev.message);
      } else if (ev.type === 'warn') {
        addLog('warn', ev.message);
      } else {
        addLog('info', ev.message);
      }
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      window.removeEventListener('focus', onFocus);
      if (unlisten) unlisten();
    };
  }, [initFromStorage, setBotStatus, addLog]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0c10] text-[#f5f5f7] overflow-hidden">
      <Titlebar />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <main className="flex-1 min-w-0 h-full overflow-hidden">
          {activeTab === 'character' && <CharacterView />}
          {activeTab === 'canvas' && <CanvasView />}
          {activeTab === 'aimcp' && <AiMcpView />}
          {activeTab === 'deploy' && <DeployView />}
        </main>

        {simulatorOpen && <SimulatorPane />}
      </div>

      <AiCoBuilderModal />
    </div>
  );
}

export default App;
