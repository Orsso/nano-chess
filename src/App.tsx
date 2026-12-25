import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import type { AgentInfo, GameResponse, PlayerColor } from '../shared/types';
import { api } from './api';
import { ChatPanel } from './components/ChatPanel';
import { ChessBoard } from './components/ChessBoard';
import { MoveHistory } from './components/MoveHistory';

type ColorChoice = PlayerColor | 'random';
type MobileTab = 'game' | 'chat';

const colorChoices: { value: ColorChoice; label: string; detail: string }[] = [
  { value: 'random', label: 'Aléatoire', detail: 'Tirage au sort' },
  { value: 'white', label: 'Blancs', detail: 'Vous commencez' },
  { value: 'black', detail: 'L’agent commence', label: 'Noirs' },
];

export default function App() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [selectedAgent, setSelectedAgent] = useState('local');
  const [colorChoice, setColorChoice] = useState<ColorChoice>('random');
  const [game, setGame] = useState<GameResponse | null>(null);
  const [orientation, setOrientation] = useState<PlayerColor>('white');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('game');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const agentList = await api.listAgents();
        if (!active) {
          return;
        }
        setAgents(agentList);
        const savedGameId = localStorage.getItem('nano-chess.game');
        if (savedGameId) {
          try {
            const savedGame = await api.getGame(savedGameId);
            if (active) {
              setGame(savedGame);
              setOrientation(savedGame.playerColor);
            }
          } catch {
            localStorage.removeItem('nano-chess.game');
          }
        }
      } catch (loadError) {
        if (active) {
          setError(errorMessage(loadError));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const startGame = async () => {
    setBusy(true);
    setError(null);
    try {
      const created = await api.createGame({ agentId: selectedAgent, playerColor: colorChoice });
      setGame(created);
      setOrientation(created.playerColor);
      localStorage.setItem('nano-chess.game', created.id);
      setMobileTab('game');
    } catch (startError) {
      setError(errorMessage(startError));
    } finally {
      setBusy(false);
    }
  };

  const playMove = async (move: string) => {
    if (!game) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await api.playMove(game.id, move);
      setGame(updated);
      localStorage.setItem('nano-chess.game', updated.id);
    } catch (moveError) {
      setError(errorMessage(moveError));
      const refreshed = await api.getGame(game.id).catch(() => null);
      if (refreshed) {
        setGame(refreshed);
      }
    } finally {
      setBusy(false);
    }
  };

  const sendMessage = async (content: string) => {
    if (!game) {
      return;
    }
    setChatBusy(true);
    setError(null);
    try {
      const updated = await api.sendMessage(game.id, content);
      setGame(updated);
    } catch (messageError) {
      setError(errorMessage(messageError));
      throw messageError;
    } finally {
      setChatBusy(false);
    }
  };

  const newGame = () => {
    setGame(null);
    setError(null);
    setMobileTab('game');
    localStorage.removeItem('nano-chess.game');
  };

  if (loading) {
    return (
      <main className="loading-screen">
        <span className="brand-mark" aria-hidden="true">♞</span>
        <p>Chargement de nano-chess…</p>
      </main>
    );
  }

  if (!game) {
    return (
      <div className="app-shell setup-screen">
        <header className="topbar">
          <div className="brand"><span className="brand-mark" aria-hidden="true">♞</span><span>nano-chess</span></div>
          <span className="pill">MVP</span>
        </header>
        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        <main className="setup-layout">
          <section className="hero">
            <p className="eyebrow">Jouer avec n’importe quel agent</p>
            <h1>Des échecs.<br /><em>Sans friction.</em></h1>
            <p className="hero-copy">Un plateau pensé pour le téléphone, des coups validés et des adversaires interchangeables.</p>
            <ul className="feature-list">
              <li><span>✓</span> Coups légaux validés côté serveur</li>
              <li><span>✓</span> Agents interchangeables</li>
              <li><span>✓</span> Discussion directement dans l’app</li>
            </ul>
          </section>
          <section className="setup-card" aria-labelledby="setup-title">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Nouvelle partie</p>
                <h2 id="setup-title">Choisissez votre adversaire</h2>
              </div>
            </div>
            <fieldset className="option-group">
              <legend>Agent</legend>
              <div className="agent-options">
                {agents.map((agent) => (
                  <label key={agent.id} className={`agent-option ${selectedAgent === agent.id ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="agent"
                      value={agent.id}
                      checked={selectedAgent === agent.id}
                      onChange={() => setSelectedAgent(agent.id)}
                    />
                    <span className="agent-option-copy">
                      <strong>{agent.name}</strong>
                      <small>{agent.description}</small>
                    </span>
                    <span className="radio-indicator" aria-hidden="true" />
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="option-group">
              <legend>Couleur</legend>
              <div className="color-options">
                {colorChoices.map((choice) => (
                  <label key={choice.value} className={`color-option ${colorChoice === choice.value ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="color"
                      value={choice.value}
                      checked={colorChoice === choice.value}
                      onChange={() => setColorChoice(choice.value)}
                    />
                    <span>{choice.label}</span>
                    <small>{choice.detail}</small>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="button" className="primary-button" onClick={() => void startGame()} disabled={busy || agents.length === 0}>
              {busy ? 'Création de la partie…' : 'Commencer la partie'}
              <span aria-hidden="true">→</span>
            </button>
            <p className="setup-footnote">Vous pourrez discuter avec l’agent pendant la partie.</p>
          </section>
        </main>
      </div>
    );
  }

  const chess = new Chess(game.fen);
  const playerTurn = chess.turn() === (game.playerColor === 'white' ? 'w' : 'b');
  const agentName = agents.find((agent) => agent.id === game.agentId)?.name ?? game.agentId;
  const statusTitle = game.status === 'checkmate'
    ? 'Échec et mat'
    : game.status === 'stalemate'
      ? 'Pat'
      : game.status === 'draw'
        ? 'Nulle'
        : busy
          ? 'L’agent réfléchit…'
          : playerTurn
            ? 'À vous de jouer'
            : 'L’agent joue…';
  const statusDetail = game.status === 'active'
    ? playerTurn ? 'Sélectionnez une pièce, puis sa destination.' : 'L’adversaire choisit un coup légal.'
    : 'Commencez une nouvelle partie pour rejouer.';

  return (
    <div className="app-shell game-screen">
      <header className="topbar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">♞</span><span>nano-chess</span></div>
        <div className="header-actions">
          <span className="agent-chip">{agentName}</span>
          <button type="button" className="secondary-button" onClick={newGame}>Nouvelle partie</button>
        </div>
      </header>
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      <main className={`game-layout ${mobileTab === 'chat' ? 'show-chat' : ''}`}>
        <section className="game-main" aria-label="Plateau de jeu">
          <div className="status-card">
            <div>
              <p className="eyebrow">{game.playerColor === 'white' ? 'Vous jouez les blancs' : 'Vous jouez les noirs'}</p>
              <h1>{statusTitle}</h1>
              <p>{statusDetail}</p>
            </div>
            <span className={`turn-indicator ${playerTurn ? 'active' : ''}`} aria-hidden="true" />
          </div>
          <ChessBoard
            key={game.fen}
            game={game}
            disabled={busy || !playerTurn}
            orientation={orientation}
            onOrientationChange={setOrientation}
            onMove={playMove}
          />
          <div className="game-meta">
            <span>{game.history.length} coup{game.history.length > 1 ? 's' : ''}</span>
            <span>{game.agentColor === 'white' ? 'Agent : blancs' : 'Agent : noirs'}</span>
          </div>
        </section>
        <aside className="side-panel" aria-label="Historique et discussion">
          <MoveHistory history={game.history} />
          <ChatPanel messages={game.messages} agentName={agentName} busy={chatBusy || busy} onSend={sendMessage} />
        </aside>
      </main>
      <nav className="mobile-tabs" aria-label="Navigation de la partie">
        <button type="button" className={mobileTab === 'game' ? 'active' : ''} onClick={() => setMobileTab('game')} aria-pressed={mobileTab === 'game'}>
          <span aria-hidden="true">♟</span> Plateau
        </button>
        <button type="button" className={mobileTab === 'chat' ? 'active' : ''} onClick={() => setMobileTab('chat')} aria-pressed={mobileTab === 'chat'}>
          <span aria-hidden="true">↗</span> Discussion
        </button>
      </nav>
    </div>
  );
}

function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="error-banner" role="alert">
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="Fermer l’alerte">×</button>
    </div>
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Une erreur inattendue est survenue.';
}
