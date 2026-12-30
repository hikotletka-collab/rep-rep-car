import { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { useStore } from "./store";
import { moveOldTracks } from "./utils/music";
import { rollRarity } from "./utils/rarity";

// Пока данные не прочитаны, приложение не открывается, чтобы не записать поверх них пустоту.
function Root() {
  const [ready, setReady] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const stop = useStore.persist.onFinishHydration(() => setReady(true));
    if (useStore.persist.hasHydrated()) setReady(true);
    navigator.storage?.persist?.();
    return stop;
  }, []);
  // Персонажи, созданные раньше, получают ранг один раз.
  useEffect(() => {
    if (!ready) return;
    void moveOldTracks();
    const { characters } = useStore.getState();
    if (characters.some((c) => !c.rarity)) useStore.setState({ characters: characters.map((c) => c.rarity ? c : { ...c, rarity: rollRarity() }) });
  }, [ready]);
  return ready ? <App /> : <p style={{ padding: 24 }}>Загружаю архив… Если надпись не исчезает, обновите страницу. Данные сайта не очищайте.</p>;
}

ReactDOM.createRoot(document.getElementById("root")!).render(<Root />);
