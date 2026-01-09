import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Heart, Clock } from 'lucide-react';

export default function TacticalBattleGame() {
  const [player, setPlayer] = useState({
    name: 'Hero',
    hp: 20,
    maxHp: 20,
    strength: 10,
  });

  const [enemy, setEnemy] = useState({
    name: 'Wild Wolf',
    hp: 20,
    maxHp: 20,
    strength: 10,
  });

  const [round, setRound] = useState(1);
  const [playerMove, setPlayerMove] = useState(null);
  const [playerStrike, setPlayerStrike] = useState(null);
  const [battleHistory, setBattleHistory] = useState([]);
  const [battleLog, setBattleLog] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null);
  const [timer, setTimer] = useState(60);

  const positions = useMemo(() => [0, 1, 2], []);

  useEffect(() => {
    if (!gameOver && timer > 0) {
      const interval = setInterval(() => {
        setTimer(t => t - 1);
      }, 1000);
      return () => clearInterval(interval);
    } else if (timer === 0 && !gameOver) {
      handleTimeout();
    }
  }, [timer, gameOver]);

  const handleTimeout = useCallback(() => {
    const playerConfirmed = playerMove !== null && playerStrike !== null;
    
    setWinner(playerConfirmed ? 'draw' : 'wolf');
    setGameOver(true);
    setBattleLog(prev => ['Time is up! ' + (playerConfirmed ? 'Draw.' : 'You failed to confirm your action.'), ...prev]);
  }, [playerMove, playerStrike]);

  const calculateDamage = useCallback((strength, currentRound) => {
    const min = strength * 0.5;
    const max = strength * 0.5 + currentRound;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }, []);

  const confirmSelection = useCallback(() => {
    if (playerMove === null || playerStrike === null) {
      alert('Please select both Move and Strike positions!');
      return;
    }

    const aiMove = Math.floor(Math.random() * 3);
    const aiStrike = Math.floor(Math.random() * 3);

    const logs = [`[Round ${round}]`];
    let newPlayerHp = player.hp;
    let newEnemyHp = enemy.hp;

    const playerHit = playerStrike === aiMove;
    if (playerHit) {
      const damage = calculateDamage(player.strength, round);
      newEnemyHp = Math.max(0, enemy.hp - damage);
      logs.push(`⚡ Your strike hit! ${enemy.name} takes ${damage} damage!`);
    } else {
      logs.push(`✗ Your strike missed!`);
    }

    const enemyHit = aiStrike === playerMove;
    if (enemyHit) {
      const damage = calculateDamage(enemy.strength, round);
      newPlayerHp = Math.max(0, player.hp - damage);
      logs.push(`⚡ ${enemy.name}'s strike hit! You take ${damage} damage!`);
    } else {
      logs.push(`✓ ${enemy.name}'s strike missed!`);
    }

    setBattleHistory(prev => [...prev, {
      round,
      playerMove,
      playerStrike,
      enemyMove: aiMove,
      enemyStrike: aiStrike,
      playerHit,
      enemyHit
    }]);

    setPlayer(p => ({ ...p, hp: newPlayerHp }));
    setEnemy(e => ({ ...e, hp: newEnemyHp }));
    setBattleLog(prev => [...logs, ...prev]);

    if (newPlayerHp <= 0 && newEnemyHp <= 0) {
      setWinner('draw');
      setGameOver(true);
    } else if (newPlayerHp <= 0) {
      setWinner('wolf');
      setGameOver(true);
    } else if (newEnemyHp <= 0) {
      setWinner('player');
      setGameOver(true);
    } else {
      setRound(r => r + 1);
      setPlayerMove(null);
      setPlayerStrike(null);
      setTimer(60);
    }
  }, [playerMove, playerStrike, round, player, enemy, calculateDamage]);

  const resetBattle = useCallback(() => {
    setPlayer({ name: 'Hero', hp: 20, maxHp: 20, strength: 10 });
    setEnemy({ name: 'Wild Wolf', hp: 20, maxHp: 20, strength: 10 });
    setRound(1);
    setPlayerMove(null);
    setPlayerStrike(null);
    setBattleHistory([]);
    setBattleLog([]);
    setGameOver(false);
    setWinner(null);
    setTimer(60);
  }, []);

  const renderCell = useCallback((rowIndex, colIndex) => {
    const minVisibleRound = Math.max(1, round - 4);
    const maxVisibleRound = round;
    
    for (const historyRound of battleHistory) {
      if (historyRound.round < minVisibleRound || historyRound.round > maxVisibleRound) {
        continue;
      }
      
      const roundOffset = historyRound.round - minVisibleRound;
      const histMoveCol = roundOffset;
      const histStrikeCol = 9 - roundOffset;
      
      if (colIndex === histMoveCol && rowIndex === historyRound.playerMove) {
        const isHit = rowIndex === historyRound.enemyStrike && historyRound.enemyHit;
        return (
          <div className="rounded flex items-center justify-center h-full" style={{ background: '#8B4513', fontSize: isHit ? '1.875rem' : 'inherit' }}>
            {isHit && <span style={{ color: '#FF8C00' }}>⚡</span>}
          </div>
        );
      }
      
      if (colIndex === histStrikeCol && rowIndex === historyRound.playerStrike) {
        const isHit = rowIndex === historyRound.enemyMove && historyRound.playerHit;
        return (
          <div className="rounded flex items-center justify-center text-3xl h-full" style={{ background: isHit ? '#8B4513' : '#6BA84E' }}>
            <span style={{ color: '#FF8C00' }}>⚡</span>
          </div>
        );
      }
      
      if (colIndex === histStrikeCol && rowIndex === historyRound.enemyMove) {
        if (!(rowIndex === historyRound.playerStrike && historyRound.playerHit)) {
          return <div className="rounded h-full" style={{ background: '#8B4513' }} />;
        }
      }
      
      if (colIndex === histMoveCol && rowIndex === historyRound.enemyStrike && !historyRound.enemyHit) {
        return (
          <div className="rounded flex items-center justify-center text-3xl h-full" style={{ background: '#6BA84E' }}>
            <span style={{ color: '#FF8C00' }}>⚡</span>
          </div>
        );
      }
    }

    const currentRoundOffset = round - minVisibleRound;
    const isPlayerMoveColumn = colIndex === currentRoundOffset;
    const isPlayerStrikeColumn = colIndex === 9 - currentRoundOffset;

    if (!gameOver && (isPlayerMoveColumn || isPlayerStrikeColumn)) {
      return (
        <div className="flex flex-col items-center justify-center gap-0.5 p-1 rounded h-full" style={{ background: '#90EE90' }}>
          {isPlayerMoveColumn && (
            <>
              <input
                type="radio"
                name="playerMove"
                id={`move-${rowIndex}`}
                checked={playerMove === rowIndex}
                onChange={() => setPlayerMove(rowIndex)}
                className="w-3 h-3"
              />
              <label htmlFor={`move-${rowIndex}`} className="text-xs text-black font-bold cursor-pointer">
                Move
              </label>
            </>
          )}
          {isPlayerStrikeColumn && (
            <>
              <input
                type="radio"
                name="playerStrike"
                id={`strike-${rowIndex}`}
                checked={playerStrike === rowIndex}
                onChange={() => setPlayerStrike(rowIndex)}
                className="w-3 h-3"
              />
              <label htmlFor={`strike-${rowIndex}`} className="text-xs text-black font-bold cursor-pointer">
                Strike
              </label>
            </>
          )}
        </div>
      );
    }

    return <div className="rounded h-full" style={{ background: '#6BA84E' }} />;
  }, [round, battleHistory, gameOver, playerMove, playerStrike]);

  const columnHeaders = useMemo(() => {
    const minVisibleRound = Math.max(1, round - 4);
    return Array.from({ length: 10 }, (_, col) => {
      const roundNum = col < 5 ? minVisibleRound + col : minVisibleRound + (9 - col);
      return roundNum <= round ? `R${roundNum}` : '';
    });
  }, [round]);

  if (gameOver) {
    const victoryMessages = {
      player: { title: '🎉 VICTORY! 🎉', subtitle: 'You defeated the Wild Wolf!', color: 'text-yellow-400' },
      wolf: { title: '💀 DEFEAT 💀', subtitle: 'The Wild Wolf has bested you...', color: 'text-red-400' },
      draw: { title: '⚔️ DRAW ⚔️', subtitle: 'Both warriors fall!', color: 'text-gray-400' }
    };
    
    const message = victoryMessages[winner];
    
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white p-4 flex items-center justify-center">
        <div className="text-center">
          <h1 className={`text-6xl font-bold ${message.color} mb-4`}>{message.title}</h1>
          <p className="text-2xl mb-8">{message.subtitle}</p>
          <button
            onClick={resetBattle}
            className="bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-12 rounded-lg text-xl transition"
          >
            Battle Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white p-2">
      <div className="max-w-6xl mx-auto">
        <div className="bg-slate-800 rounded-lg p-4 mb-3 border-2 border-slate-600">
          <div className="text-center mb-3">
            <h2 className="text-2xl font-bold text-yellow-400">Round {round}</h2>
          </div>

          <div className="bg-black bg-opacity-50 rounded-lg p-3 mb-3 flex justify-center">
            <div style={{ maxWidth: '600px' }}>
              <div className="grid gap-0.5 mb-1" style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}>
                {columnHeaders.map((label, col) => (
                  <div key={col} className="text-center text-xs font-bold text-yellow-400">
                    {label}
                  </div>
                ))}
              </div>
              <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}>
                {positions.map(row => (
                  Array.from({ length: 10 }, (_, col) => (
                    <div key={`${row}-${col}`} className="aspect-square border border-slate-700" style={{ width: '50px', fontSize: '0.7rem' }}>
                      {renderCell(row, col)}
                    </div>
                  ))
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-start justify-center gap-4 mb-3">
            <CharacterCard
              name={player.name}
              hp={player.hp}
              maxHp={player.maxHp}
              colorScheme="blue"
            />

            <div className="flex flex-col items-center justify-start gap-2 pt-8">
              <div className="flex items-center gap-2 text-xl font-bold">
                <Clock className={timer <= 10 ? 'text-red-400' : 'text-yellow-400'} size={18} />
                <span className={timer <= 10 ? 'text-red-400' : 'text-yellow-400'}>{timer}s</span>
              </div>
              <button
                onClick={confirmSelection}
                className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg transition whitespace-nowrap"
              >
                Confirm Action
              </button>
            </div>

            <CharacterCard
              name={enemy.name}
              hp={enemy.hp}
              maxHp={enemy.maxHp}
              colorScheme="purple"
            />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-3 border-2 border-slate-600">
          <h3 className="font-bold mb-2 text-yellow-400 text-sm">Battle Log</h3>
          <div className="bg-black bg-opacity-50 rounded p-2 h-28 overflow-y-auto text-xs">
            {battleLog.length === 0 ? (
              <p className="text-slate-400">Battle begins...</p>
            ) : (
              battleLog.map((log, i) => (
                <div key={i} className="mb-1 text-slate-200">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CharacterCard({ name, hp, maxHp, colorScheme }) {
  const colors = {
    blue: { bg: 'bg-blue-900', border: 'border-blue-500', bar: 'bg-green-500' },
    purple: { bg: 'bg-purple-900', border: 'border-purple-500', bar: 'bg-red-500' }
  };
  
  const color = colors[colorScheme];
  const hpPercentage = (hp / maxHp) * 100;
  
  return (
    <div className={`${color.bg} bg-opacity-40 rounded-lg p-4 border-2 ${color.border} flex-1`} style={{ maxWidth: '250px' }}>
      <div className="flex flex-col items-center mb-4">
        <div className="bg-gray-600 rounded-lg mb-3" style={{ width: '170px', height: '220px' }} />
        <span className="font-bold text-base">{name}</span>
      </div>
      <div className="flex items-center gap-2">
        <Heart className="text-red-400" size={16} />
        <div className="flex-1 bg-black rounded-full h-5">
          <div
            className={`${color.bar} h-5 rounded-full transition-all`}
            style={{ width: `${hpPercentage}%` }}
          />
        </div>
        <span className="font-bold text-sm">{hp}/{maxHp}</span>
      </div>
    </div>
  );
}
