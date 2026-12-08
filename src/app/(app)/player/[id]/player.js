"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fetchBook } from "@/lib/books";
import { BookCover, ErrorNotice, LoadingPage } from "@/app/components";
import { formatClock } from "@/lib/format";

import { useAuth } from "@/app/providers";

export function Player({ bookId }) {
  const { user, openAuthModal, isPremium, markBookFinished } = useAuth();
  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [playerError, setPlayerError] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    let ignore = false;

    async function loadBook() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await fetchBook(bookId);
        if (!ignore) {
          setBook(result);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(error.message);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadBook();
    return () => {
      ignore = true;
    };
  }, [bookId]);

  async function togglePlayback() {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    setPlayerError("");

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch (error) {
        setPlayerError(`Audio could not be played: ${error.message}`);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }

  function skipAudio(seconds) {
    const audio = audioRef.current;

    if (audio) {
      audio.currentTime = Math.min(
        Math.max(audio.currentTime + seconds, 0),
        duration || audio.duration || 0,
      );
      setCurrentTime(audio.currentTime);
    }
  }

  async function handleAudioEnded() {
    setIsPlaying(false);

    if (!user || !book) {
      return;
    }

    try {
      await markBookFinished(book);
    } catch (error) {
      setPlayerError(
        `Your finished-book status could not be saved: ${error.message}`,
      );
    }
  }

  if (isLoading) {
    return <LoadingPage title="Preparing your book..." />;
  }

  if (errorMessage || !book) {
    return (
      <ErrorNotice>
        {errorMessage || "This book could not be found."}
      </ErrorNotice>
    );
  }

  if (!user) {
    return (
      <div className="access-message">
        <h1>Log in to continue</h1>
        <p>Sign in to listen to this book and keep track of your progress.</p>
        <button
          className="btn"
          onClick={() => openAuthModal(`/player/${book.id}`)}
        >
          Log in or register
        </button>
      </div>
    );
  }

  if (book.subscriptionRequired && !isPremium) {
    return (
      <div className="access-message">
        <h1>This book is part of Premium</h1>
        <p>Choose a plan to continue listening to this book.</p>
        <Link className="btn" href="/choose-plan">
          See plans
        </Link>
      </div>
    );
  }

  return (
    <div className="screen player-screen">
      <h1>{book.title}</h1>
      {playerError && <ErrorNotice>{playerError}</ErrorNotice>}
      {!book.audioLink && (
        <p className="notice">Audio is not available for this title.</p>
      )}
      <section className="player-summary">
        <p>
          {book.summary || "A written summary is not available for this book."}
        </p>
      </section>
      {book.audioLink && (
        <>
          <audio
            ref={audioRef}
            src={book.audioLink}
            preload="metadata"
            onLoadedMetadata={(event) =>
              setDuration(event.currentTarget.duration)
            }
            onTimeUpdate={(event) =>
              setCurrentTime(event.currentTarget.currentTime)
            }
            onEnded={handleAudioEnded}
            onPause={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onError={() =>
              setPlayerError("This book's audio could not be loaded.")
            }
          />
          <div className="audio-player">
            <div className="audio-player__book">
              <BookCover book={book} className="audio-player__cover" />
              <div>
                <p className="audio-player__title">{book.title}</p>
                <p className="audio-player__author">{book.author}</p>
              </div>
            </div>
            <div className="audio-player__controls">
              <button
                type="button"
                aria-label="Skip back 10 seconds"
                onClick={() => skipAudio(-10)}
              >
                <SkipIcon direction="back" />
              </button>
              <button
                className="audio-player__play"
                type="button"
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
                onClick={togglePlayback}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7 4h4v16H7zM13 4h4v16h-4z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 4.5v15l12-7.5z" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                aria-label="Skip forward 10 seconds"
                onClick={() => skipAudio(10)}
              >
                <SkipIcon direction="forward" />
              </button>
            </div>
            <div className="audio-player__timeline">
              <span>{formatClock(currentTime)}</span>
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="1"
                value={Math.min(currentTime, duration || 0)}
                aria-label="Audio position"
                onChange={(event) => {
                  const nextTime = Number(event.target.value);
                  if (audioRef.current) {
                    audioRef.current.currentTime = nextTime;
                    setCurrentTime(nextTime);
                  }
                }}
              />
              <span>{formatClock(duration || 0)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SkipIcon({ direction }) {
  const isBack = direction === "back";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={
          isBack
            ? "M7 16a9 9 0 1 0 3-6.7M7 6v5h5"
            : "M25 16a9 9 0 1 1-3-6.7M25 6v5h-5"
        }
      />
      <text
        x="16"
        y="20"
        textAnchor="middle"
        fontSize="9"
        fontWeight="700"
        fill="currentColor"
        stroke="none"
      >
        10
      </text>
    </svg>
  );
}
