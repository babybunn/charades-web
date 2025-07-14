'use client'
import { useEffect, useRef, useState } from 'react'
import './globals.css'

// Starter crypto-related word list
const WORDS = [
  'Bitcoin',
  'Ethereum',
  'Solana',
  'Binance',
  'Vitalik Buterin',
  'Satoshi Nakamoto',
  'Dogecoin',
  'Cardano',
  'Polygon',
  'Avalanche',
  'CZ',
  'Coinbase',
  'Kraken',
  'Uniswap',
  'Chainlink',
  'NFT',
  'OpenSea',
  'Metamask',
  'Ledger',
  'Trezor',
  'Ripple',
  'XRP',
  'Litecoin',
  'Shiba Inu',
  'Aave',
  'DeFi',
  'Staking',
  'Gas Fees',
  'Smart Contract',
  'Layer 2',
  'Arbitrum',
  'Optimism',
  'Block Explorer',
  'Etherscan',
  'DAO',
  'Stablecoin',
  'USDT',
  'USDC',
  'DEX',
  'Yield Farming',
]

const GAME_DURATION = 10 // seconds

function shuffle(array: string[]) {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

type Result = { word: string; result: 'guessed' | 'skipped' }

export default function Home() {
  const [started, setStarted] = useState(false)
  const [getReady, setGetReady] = useState(false) // NEW: get ready state
  const [getReadyTime, setGetReadyTime] = useState(3) // NEW: get ready timer
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [words, setWords] = useState<string[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [gameOver, setGameOver] = useState(false)
  const [orientationActive, setOrientationActive] = useState(false)
  const lastActionRef = useRef<'none' | 'up' | 'down'>('none')
  const vibratedRef = useRef(false) // NEW: track if vibration has occurred

  // Start game: now triggers get ready countdown
  const startGame = () => {
    setWords(shuffle(WORDS))
    setStarted(true)
    setGetReady(true)
    setGetReadyTime(3)
    setTimeLeft(GAME_DURATION)
    setCurrentIdx(0)
    setResults([])
    setGameOver(false)
    setOrientationActive(false) // Will activate after get ready
    vibratedRef.current = false // Reset vibration for new game
  }

  // Get Ready countdown effect
  useEffect(() => {
    if (!getReady) return
    if (getReadyTime <= 0) {
      setGetReady(false)
      setOrientationActive(true)
      return
    }
    const timer = setTimeout(() => setGetReadyTime(getReadyTime - 1), 1000)
    return () => clearTimeout(timer)
  }, [getReady, getReadyTime])

  // Timer
  useEffect(() => {
    if (!started || gameOver || getReady) return
    if (timeLeft <= 0) {
      setGameOver(true)
      setOrientationActive(false)
      return
    }
    // Vibrate when time is <= 3s, only once
    if (timeLeft <= 3 && !vibratedRef.current) {
      if (typeof window !== 'undefined' && window.navigator.vibrate) {
        window.navigator.vibrate([300, 100, 300])
      }
      vibratedRef.current = true
    }
    const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
    return () => clearTimeout(timer)
  }, [started, timeLeft, gameOver, getReady])

  // Device orientation handler
  useEffect(() => {
    if (!orientationActive) return

    let lastBeta = 0
    const THRESHOLD = 45
    const COOLDOWN = 1000 // ms to wait before allowing next tilt
    let lastTiltTime = 0

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (!event.beta) return

      const now = Date.now()
      if (now - lastTiltTime < COOLDOWN) return

      const currentBeta = event.beta
      const tiltDifference = currentBeta - lastBeta

      // Debug info during development
      console.log('Beta (front/back tilt):', currentBeta)
      console.log('Tilt difference:', tiltDifference)

      // Tilt down (phone face down): beta increases significantly
      if (tiltDifference > THRESHOLD) {
        lastTiltTime = now
        handleGuess('guessed')
        if (window.navigator.vibrate) {
          window.navigator.vibrate(100) // Short vibration for feedback
        }
      }
      // Tilt up (phone face up): beta decreases significantly
      else if (tiltDifference < -THRESHOLD) {
        lastTiltTime = now
        handleGuess('skipped')
        if (window.navigator.vibrate) {
          window.navigator.vibrate([50, 50, 50]) // Triple short vibration for skip
        }
      }

      lastBeta = currentBeta
    }

    window.addEventListener('deviceorientation', handleOrientation)
    return () => window.removeEventListener('deviceorientation', handleOrientation)
  }, [orientationActive])

  // Add debug info display during development
  const [debugInfo, setDebugInfo] = useState({ beta: 0 })
  useEffect(() => {
    if (!orientationActive) return

    const debugHandler = (event: DeviceOrientationEvent) => {
      if (event.beta !== null) {
        setDebugInfo({ beta: event.beta })
      }
    }

    window.addEventListener('deviceorientation', debugHandler)
    return () => window.removeEventListener('deviceorientation', debugHandler)
  }, [orientationActive])

  // Reset lastActionRef after word changes
  useEffect(() => {
    lastActionRef.current = 'none'
  }, [currentIdx])

  const handleGuess = (result: 'guessed' | 'skipped') => {
    setResults((prev) => [...prev, { word: words[currentIdx], result }])
    if (currentIdx < words.length - 1) {
      setCurrentIdx(currentIdx + 1)
    } else {
      setGameOver(true)
      setOrientationActive(false)
    }
  }

  // Manual buttons for desktop testing
  const handleManual = (result: 'guessed' | 'skipped') => {
    if (gameOver) return
    handleGuess(result)
  }

  // Score
  const score = results.filter((r) => r.result === 'guessed').length

  // Colorful background
  // const bgGradient = 'linear-gradient(135deg, #ff69b4 0%, #b2ff59 50%, #fff176 100%)'

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'black',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {!started && (
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '2.5rem', color: '#ff69b4', marginBottom: 16 }}>
            Crypto Charades
          </h1>
          <p style={{ fontSize: '1.2rem', color: '#333', marginBottom: 32 }}>
            Guess as many crypto words as you can in 180 seconds!
            <br />
            Tilt <b>down</b> for correct, <b>up</b> to skip.
          </p>
          <button
            onClick={startGame}
            style={{
              background: '#b2ff59',
              color: '#333',
              fontWeight: 'bold',
              fontSize: '1.5rem',
              border: 'none',
              borderRadius: 16,
              padding: '16px 40px',
              boxShadow: '0 4px 16px #ff69b4aa',
              cursor: 'pointer',
              marginTop: 24,
            }}
          >
            Start Game
          </button>
        </div>
      )}

      {/* Get Ready Countdown Screen */}
      {started && getReady && (
        <div style={{ textAlign: 'center', width: '100%' }}>
          <div
            style={{
              fontSize: '2.5rem',
              color: '#ff69b4',
              fontWeight: 'bold',
              marginBottom: 24,
              marginTop: 32,
            }}
          >
            Get Ready!
          </div>
          <div
            style={{
              fontSize: '1.5rem',
              color: '#b2ff59',
              marginBottom: 32,
            }}
          >
            Turn your phone to face your friends
          </div>
          <div
            style={{
              fontSize: '4rem',
              color: '#fff176',
              fontWeight: 'bold',
              marginBottom: 16,
            }}
          >
            {getReadyTime}
          </div>
        </div>
      )}

      {started && !gameOver && !getReady && (
        <div style={{ textAlign: 'center', width: '100%' }}>
          <div style={{ fontSize: '1.2rem', color: '#fff176', marginBottom: 8 }}>
            Time Left: <b>{timeLeft}s</b>
          </div>
          {/* Add debug info during development */}
          <div style={{ fontSize: '0.8rem', color: '#666', marginBottom: 8 }}>
            Beta: {debugInfo.beta.toFixed(1)}°
          </div>
          <div
            style={{
              background: '#fff',
              color: '#ff69b4',
              borderRadius: 24,
              padding: '40px 16px',
              margin: '32px auto',
              maxWidth: 320,
              fontSize: '2rem',
              fontWeight: 'bold',
              boxShadow: '0 2px 16px #b2ff5988',
              minHeight: 120,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {words[currentIdx]}
          </div>
          <div style={{ marginTop: 32, color: '#fff', fontSize: '1rem' }}>
            <b>Instructions:</b>
            <br />
            Tilt phone <span style={{ color: '#b2ff59' }}>face down</span> for correct (+1 point)
            <br />
            Tilt phone <span style={{ color: '#fff176' }}>face up</span> to skip
          </div>
          <div style={{ marginTop: 24 }}>
            <button
              onClick={() => handleManual('guessed')}
              style={{
                background: '#ff69b4',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                padding: '12px 32px',
                fontSize: '1.2rem',
                marginRight: 16,
                boxShadow: '0 2px 8px #fff17688',
                cursor: 'pointer',
              }}
            >
              Correct (↓)
            </button>
            <button
              onClick={() => handleManual('skipped')}
              style={{
                background: '#fff176',
                color: '#333',
                border: 'none',
                borderRadius: 12,
                padding: '12px 32px',
                fontSize: '1.2rem',
                boxShadow: '0 2px 8px #ff69b488',
                cursor: 'pointer',
              }}
            >
              Skip (↑)
            </button>
          </div>
        </div>
      )}

      {gameOver && (
        <div style={{ textAlign: 'center', width: '100%' }}>
          <h2 style={{ color: '#b2ff59', fontSize: '2rem', marginBottom: 8 }}>Time&apos;s Up!</h2>
          <div style={{ fontSize: '1.5rem', color: '#ff69b4', marginBottom: 16 }}>
            Score: <b>{score}</b>
          </div>
          <div
            style={{
              margin: '0 auto',
              maxWidth: 340,
              background: '#fff',
              borderRadius: 16,
              padding: 16,
              boxShadow: '0 2px 12px #b2ff5988',
            }}
          >
            <h3 style={{ color: '#ff69b4', fontSize: '1.2rem', marginBottom: 8 }}>Results</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {results.map((r, i) => (
                <li
                  key={i}
                  style={{
                    marginBottom: 8,
                    color: r.result === 'guessed' ? '#b2ff59' : '#fff176',
                    fontWeight: r.result === 'guessed' ? 'bold' : 'normal',
                  }}
                >
                  {r.word} {r.result === 'guessed' ? '✔️' : '⏭️'}
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={startGame}
            style={{
              background: '#ff69b4',
              color: '#fff',
              fontWeight: 'bold',
              fontSize: '1.2rem',
              border: 'none',
              borderRadius: 12,
              padding: '12px 32px',
              marginTop: 32,
              boxShadow: '0 2px 8px #fff17688',
              cursor: 'pointer',
            }}
          >
            Play Again
          </button>
        </div>
      )}
    </main>
  )
}
