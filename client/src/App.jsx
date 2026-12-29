import { useEffect, useState, useCallback, useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { socket } from './utils/socket';
import {
  getOrCreatePlayerId,
  getSavedRoomCode,
  saveRoomCode,
  clearSavedRoomCode,
  getSavedPlayerName,
  savePlayerName,
} from './utils/storage';
import HeaderBanner from './components/HeaderBanner';
import HomeScreen from './components/HomeScreen';
import WaitingRoom from './components/WaitingRoom';
import GameBoard from './components/GameBoard';
import CardArchiveModal from './components/CardArchiveModal';
import RulesGuideModal from './components/RulesGuideModal';
import PortraitRotateOverlay from './components/PortraitRotateOverlay';
import ServerWakeUpScreen from './components/ServerWakeUpScreen';
import { preloadCardBackImage } from './utils/cardImages';

export default function App() {
  const [playerId] = useState(() => getOrCreatePlayerId());
  const [savedName, setSavedName] = useState(() => getSavedPlayerName());
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [isWakeScreenVisible, setIsWakeScreenVisible] = useState(false);
  const [isReconnectingRoom, setIsReconnectingRoom] = useState(() => Boolean(getSavedRoomCode()));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState(null);
  const [isCardsModalOpen, setIsCardsModalOpen] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const toastTimerRef = useRef(null);
  const gameStateRef = useRef(null);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    if (!message) return;
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const attemptAutoReconnect = useCallback(() => {
    const savedCode = getSavedRoomCode();
    if (!savedCode || !playerId) {
      setIsReconnectingRoom(false);
      return;
    }

    setIsReconnectingRoom(true);
    socket.emit(
      'room:reconnect',
      { roomCode: savedCode, playerId },
      (response) => {
        setIsReconnectingRoom(false);
        if (response?.ok && response.room) {
          setRoom(response.room);
          if (response.game !== undefined) {
            setGameState(response.game);
          }
          saveRoomCode(response.room.code);
          if (response.playerName) {
            savePlayerName(response.playerName);
            setSavedName(response.playerName);
          }
          showToast(`กลับเข้าที่นั่ง #${(response.seatIndex ?? 0) + 1} สำเร็จ`, 'mint');
        } else {
          clearSavedRoomCode();
          setRoom(null);
          setGameState(null);
        }
      }
    );
  }, [playerId, showToast]);

  useEffect(() => {
    preloadCardBackImage();
  }, []);

  // หน่วงเวลาสั้นๆ 350ms ก่อนแสดงหน้าจอปลุกคุณหมอ (ไม่ให้กะพริบเวลาเน็ตไว แต่แสดงทันทีเมื่อเซิร์ฟเวอร์ Render กำลังตื่น)
  useEffect(() => {
    if (isConnected) {
      setIsWakeScreenVisible(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsWakeScreenVisible(true);
    }, 350);
    return () => clearTimeout(timer);
  }, [isConnected]);

  useEffect(() => {
    const onConnect = () => {
      setIsConnected(true);
      attemptAutoReconnect();
    };

    const onDisconnect = () => {
      setIsConnected(false);
      setIsSubmitting(false);
    };

    const onRoomUpdated = (payload) => {
      if (payload?.room) {
        setRoom(payload.room);
        saveRoomCode(payload.room.code);
        if (payload.room.status === 'WAITING') {
          setGameState(null);
        } else if (payload.room.status === 'PLAYING' && !gameStateRef.current) {
          socket.emit('game:getState', { roomCode: payload.room.code }, (res) => {
            if (res?.ok && res.game) {
              setGameState(res.game);
            }
          });
        }
      }
    };

    const onGameState = (payload) => {
      setGameState(payload?.game || null);
    };

    const onRoomToast = (payload) => {
      if (payload?.message) {
        showToast(payload.message, payload.type || 'info');
      }
    };

    const onGameStarted = (payload) => {
      if (payload?.room) {
        setRoom(payload.room);
        showToast('เริ่มเกมแล้ว! ลุยเลย!', 'mint');
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:updated', onRoomUpdated);
    socket.on('game:state', onGameState);
    socket.on('room:toast', onRoomToast);
    socket.on('game:started', onGameStarted);

    if (socket.connected) {
      attemptAutoReconnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:updated', onRoomUpdated);
      socket.off('game:state', onGameState);
      socket.off('room:toast', onRoomToast);
      socket.off('game:started', onGameStarted);
    };
  }, [attemptAutoReconnect, showToast]);

  const handleCreateRoom = (rawName) => {
    const cleanName = String(rawName || '').trim();
    if (!cleanName) {
      setErrorMessage('กรุณากรอกชื่อเล่นก่อนสร้างห้อง');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    savePlayerName(cleanName);
    setSavedName(cleanName);

    socket.emit(
      'room:create',
      { playerId, playerName: cleanName },
      (response) => {
        setIsSubmitting(false);
        if (!response?.ok) {
          setErrorMessage(response?.message || 'ไม่สามารถสร้างห้องได้');
          return;
        }
        setRoom(response.room);
        setGameState(null);
        saveRoomCode(response.room.code);
        showToast(`สร้างห้อง ${response.room.code} สำเร็จ`, 'mint');
      }
    );
  };

  const handleJoinRoom = (rawCode, rawName) => {
    const cleanName = String(rawName || '').trim();
    const cleanCode = String(rawCode || '')
      .trim()
      .toUpperCase();

    if (!cleanName) {
      setErrorMessage('กรุณากรอกชื่อเล่นก่อนเข้าร่วมห้อง');
      return;
    }
    if (cleanCode.length !== 4) {
      setErrorMessage('กรุณากรอกรหัสห้อง 4 ตัวอักษรให้ครบถ้วน');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    savePlayerName(cleanName);
    setSavedName(cleanName);

    socket.emit(
      'room:join',
      { roomCode: cleanCode, playerId, playerName: cleanName },
      (response) => {
        setIsSubmitting(false);
        if (!response?.ok) {
          setErrorMessage(response?.message || 'ไม่สามารถเข้าห้องได้');
          return;
        }
        setRoom(response.room);
        if (response.game !== undefined) {
          setGameState(response.game);
        }
        saveRoomCode(response.room.code);
        showToast(
          response.reconnected
            ? `กลับเข้าที่นั่งเดิมในห้อง ${response.room.code}`
            : `เข้าร่วมห้อง ${response.room.code} สำเร็จ`,
          'mint'
        );
      }
    );
  };

  const handleLeaveRoom = () => {
    if (!room) return;
    setIsSubmitting(true);
    socket.emit(
      'room:leave',
      { roomCode: room.code, playerId },
      () => {
        setIsSubmitting(false);
        clearSavedRoomCode();
        setRoom(null);
        setGameState(null);
        showToast('ออกจากห้องเรียบร้อยแล้ว', 'info');
      }
    );
  };

  const handleStartGame = () => {
    if (!room) return;
    setIsSubmitting(true);
    socket.emit(
      'room:start',
      { roomCode: room.code, playerId },
      (response) => {
        setIsSubmitting(false);
        if (!response?.ok) {
          showToast(response?.message || 'ไม่สามารถเริ่มเกมได้', 'warning');
          return;
        }
        setRoom(response.room);
        if (response.game) {
          setGameState(response.game);
        }
      }
    );
  };

  const handleReturnToLobby = () => {
    if (!room) return;
    socket.emit(
      'room:back_to_lobby',
      { roomCode: room.code, playerId },
      (response) => {
        if (response?.ok && response.room) {
          setRoom(response.room);
          setGameState(null);
        }
      }
    );
  };

  const isPlaying = room?.status === 'PLAYING';

  return (
    <div className="h-dvh w-dvw min-h-0 min-w-0 overflow-hidden bg-medical-grid relative flex flex-col">
      {/* หน้าจอเตือนให้หมุนมือถือเป็นแนวนอนเมื่อถือแนวตั้ง (z-100) */}
      <PortraitRotateOverlay />

      {!isPlaying && (
        <HeaderBanner
          playerId={playerId}
          isConnected={isConnected}
          onOpenCards={() => setIsCardsModalOpen(true)}
          onOpenRules={() => setIsRulesModalOpen(true)}
        />
      )}

      {/* แถบ Toast แจ้งเตือนเหตุการณ์สด (z-70 ไม่บัง Portrait Overlay) */}
      {toast && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-70 pointer-events-none max-w-[88dvw]">
          <div
            className={`px-4 py-1.5 h-tall:px-5 h-tall:py-2 rounded-full border-2 border-[#0B0D1A] text-xs h-tall:text-sm font-extrabold shadow-[0_4px_0_#0B0D1A] truncate ${
              toast.type === 'mint'
                ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                : toast.type === 'warning'
                  ? 'bg-[#FF5A5F] text-white'
                  : 'bg-[#FFB703] text-[#0B0D1A]'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {!room && !isConnected && isWakeScreenVisible ? (
        <ServerWakeUpScreen />
      ) : isReconnectingRoom && !room ? (
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto safe-landscape-pad flex flex-col items-center justify-center px-6 text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-[#2EC4B6] animate-spin" />
          </div>
          <h2 className="text-sm h-tall:text-base font-extrabold text-white">
            กำลังกลับเข้าสู่ที่นั่งเดิม...
          </h2>
          <p className="text-xs h-tall:text-sm text-[#A5AED6]">ห้อง {getSavedRoomCode()}</p>
        </div>
      ) : !room ? (
        <HomeScreen
          initialName={savedName}
          isConnected={isConnected}
          isSubmitting={isSubmitting}
          errorMessage={errorMessage}
          onClearError={() => setErrorMessage('')}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : isPlaying ? (
        <GameBoard
          room={room}
          game={gameState}
          myPlayerId={playerId}
          isConnected={isConnected}
          onOpenCards={() => setIsCardsModalOpen(true)}
          onOpenRules={() => setIsRulesModalOpen(true)}
          onPlayAgain={handleStartGame}
          onReturnToLobby={handleReturnToLobby}
          onLeaveRoom={handleLeaveRoom}
          onNotify={showToast}
        />
      ) : (
        <WaitingRoom
          room={room}
          myPlayerId={playerId}
          isSubmitting={isSubmitting}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      <CardArchiveModal
        isOpen={isCardsModalOpen}
        onClose={() => setIsCardsModalOpen(false)}
      />

      <RulesGuideModal
        isOpen={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
      />
    </div>
  );
}
