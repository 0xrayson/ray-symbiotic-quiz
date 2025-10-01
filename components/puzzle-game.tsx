"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Shuffle, RotateCcw, Trophy } from "lucide-react"
import confetti from "canvas-confetti"

type Tile = {
  id: number
  position: number
  isEmpty: boolean
}

const GRID_SIZE = 3
const TILE_COUNT = GRID_SIZE * GRID_SIZE

function createSolvedPuzzle(): Tile[] {
  return Array.from({ length: TILE_COUNT }, (_, i) => ({
    id: i,
    position: i,
    isEmpty: i === TILE_COUNT - 1,
  }))
}

function shufflePuzzle(tiles: Tile[]): Tile[] {
  const shuffled = [...tiles]
  // Perform random valid moves to ensure solvability
  for (let i = 0; i < 100; i++) {
    const emptyTile = shuffled.find((t) => t.isEmpty)!
    const validMoves = getValidMoves(shuffled, emptyTile.position)
    const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)]
    const tileToMove = shuffled.find((t) => t.position === randomMove)!

    const tempPos = emptyTile.position
    emptyTile.position = tileToMove.position
    tileToMove.position = tempPos
  }
  return shuffled
}

function getValidMoves(tiles: Tile[], emptyPosition: number): number[] {
  const row = Math.floor(emptyPosition / GRID_SIZE)
  const col = emptyPosition % GRID_SIZE
  const moves: number[] = []

  if (row > 0) moves.push((row - 1) * GRID_SIZE + col) // Up
  if (row < GRID_SIZE - 1) moves.push((row + 1) * GRID_SIZE + col) // Down
  if (col > 0) moves.push(row * GRID_SIZE + (col - 1)) // Left
  if (col < GRID_SIZE - 1) moves.push(row * GRID_SIZE + (col + 1)) // Right

  return moves
}

function isPuzzleSolved(tiles: Tile[]): boolean {
  return tiles.every((tile) => tile.id === tile.position)
}

export function PuzzleGame() {
  const [tiles, setTiles] = useState<Tile[]>(createSolvedPuzzle())
  const [moves, setMoves] = useState(0)
  const [isStarted, setIsStarted] = useState(false)
  const [isSolved, setIsSolved] = useState(false)
  const [bestScore, setBestScore] = useState<number | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem("symbiotic-puzzle-best")
    if (saved) setBestScore(Number.parseInt(saved))
  }, [])

  const handleShuffle = useCallback(() => {
    setTiles(shufflePuzzle(createSolvedPuzzle()))
    setMoves(0)
    setIsStarted(true)
    setIsSolved(false)
  }, [])

  const handleReset = useCallback(() => {
    setTiles(createSolvedPuzzle())
    setMoves(0)
    setIsStarted(false)
    setIsSolved(false)
  }, [])

  const handleTileClick = useCallback(
    (clickedTile: Tile) => {
      if (clickedTile.isEmpty || isSolved) return

      const emptyTile = tiles.find((t) => t.isEmpty)!
      const validMoves = getValidMoves(tiles, emptyTile.position)

      if (validMoves.includes(clickedTile.position)) {
        const newTiles = tiles.map((tile) => {
          if (tile.id === clickedTile.id) {
            return { ...tile, position: emptyTile.position }
          }
          if (tile.isEmpty) {
            return { ...tile, position: clickedTile.position }
          }
          return tile
        })

        setTiles(newTiles)
        setMoves((m) => m + 1)

        if (isPuzzleSolved(newTiles)) {
          setIsSolved(true)
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          })

          if (!bestScore || moves + 1 < bestScore) {
            setBestScore(moves + 1)
            localStorage.setItem("symbiotic-puzzle-best", String(moves + 1))
          }
        }
      }
    },
    [tiles, isSolved, moves, bestScore],
  )

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 gap-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl md:text-5xl font-bold text-secondary font-[family-name:var(--font-space-grotesk)]">
          Symbiotic Puzzle
        </h1>
        <p className="text-lg text-card-foreground font-[family-name:var(--font-dm-sans)]">
          Slide the tiles to recreate the logo
        </p>
      </div>

      <Card className="p-6 space-y-6 bg-card shadow-xl">
        <div className="flex justify-between items-center gap-4 flex-wrap">
          <div className="flex gap-4 text-sm font-[family-name:var(--font-dm-sans)]">
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary">{moves}</div>
              <div className="text-muted-foreground">Moves</div>
            </div>
            {bestScore && (
              <div className="text-center">
                <div className="text-2xl font-bold text-primary flex items-center gap-1">
                  <Trophy className="w-5 h-5" />
                  {bestScore}
                </div>
                <div className="text-muted-foreground">Best</div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleShuffle}
              variant="default"
              size="sm"
              className="bg-secondary text-secondary-foreground hover:bg-secondary/90"
            >
              <Shuffle className="w-4 h-4 mr-2" />
              {isStarted ? "Shuffle" : "Start"}
            </Button>
            <Button onClick={handleReset} variant="outline" size="sm" disabled={!isStarted}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </div>

        <div
          className="grid gap-1 bg-border p-1 rounded-lg"
          style={{
            gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
            width: "min(90vw, 400px)",
            height: "min(90vw, 400px)",
          }}
        >
          {tiles
            .sort((a, b) => a.position - b.position)
            .map((tile) => (
              <button
                key={tile.id}
                onClick={() => handleTileClick(tile)}
                disabled={tile.isEmpty || !isStarted}
                className={`
                  relative overflow-hidden rounded transition-all duration-200
                  ${
                    tile.isEmpty
                      ? "bg-muted cursor-default"
                      : "bg-white cursor-pointer hover:scale-[0.98] active:scale-95 shadow-md"
                  }
                  ${!isStarted && !tile.isEmpty ? "opacity-50" : ""}
                `}
                style={{
                  aspectRatio: "1",
                }}
              >
                {!tile.isEmpty && (
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: "url(/symbiotic-logo.png)",
                      backgroundSize: "300%",
                      backgroundPosition: `${(tile.id % GRID_SIZE) * 50}% ${Math.floor(tile.id / GRID_SIZE) * 50}%`,
                    }}
                  />
                )}
              </button>
            ))}
        </div>

        {isSolved && (
          <div className="text-center space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-2xl font-bold text-secondary font-[family-name:var(--font-space-grotesk)]">
              🎉 Puzzle Solved!
            </div>
            <p className="text-muted-foreground font-[family-name:var(--font-dm-sans)]">
              You completed it in {moves} moves
            </p>
          </div>
        )}
      </Card>

      <div className="text-center text-sm text-muted-foreground max-w-md font-[family-name:var(--font-dm-sans)]">
        <p>
          Click on tiles adjacent to the empty space to slide them. Arrange all tiles to recreate the Symbiotic logo!
        </p>
      </div>

      <div className="text-center text-sm text-muted-foreground font-[family-name:var(--font-dm-sans)]">
        <p>
          made with 💚 love by{" "}
          <a
            href="https://x.com/0xrayson"
            target="_blank"
            rel="noopener noreferrer"
            className="text-secondary hover:underline transition-colors"
          >
            @0xrayson
          </a>
        </p>
      </div>
    </div>
  )
}
