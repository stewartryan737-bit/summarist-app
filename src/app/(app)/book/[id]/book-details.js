"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchBook } from "@/lib/books";
import { BookCover, ErrorNotice, LoadingPage } from "@/app/components";
import { formatClock } from "@/lib/format";

import { useAuth } from "@/app/providers";

export function BookDetails({ bookId }) {
  const { user, openAuthModal, saveBook, savedBookIds, isPremium } = useAuth();
  const router = useRouter();
  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [audioDuration, setAudioDuration] = useState(null);

  useEffect(() => {
    if (!book?.audioLink) {
      return undefined;
    }

    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => setAudioDuration(audio.duration);
    audio.src = book.audioLink;

    return () => {
      audio.onloadedmetadata = null;
      audio.removeAttribute("src");
    };
  }, [book]);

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

  if (isLoading) {
    return <LoadingPage title="Loading book details..." />;
  }

  if (errorMessage || !book) {
    return (
      <div className="screen">
        <ErrorNotice>
          {errorMessage || "This book could not be found."}
        </ErrorNotice>
        <Link className="text-link" href="/for-you">
          Back to For you
        </Link>
      </div>
    );
  }

  function startReading() {
    if (!user) {
      openAuthModal(`/book/${book.id}`);
      return;
    }

    if (book.subscriptionRequired && !isPremium) {
      router.push("/choose-plan");
      return;
    }

    router.push(`/player/${book.id}`);
  }

  async function handleSaveBook() {
    setActionError("");

    if (!user) {
      openAuthModal(`/book/${book.id}`);
      return;
    }

    setIsSaving(true);

    try {
      await saveBook(book);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  const hasAudio = Boolean(book.audioLink);
  const isSaved = savedBookIds.includes(book.id);

  return (
    <article className="screen book-details">
      <div className="book-details__top">
        <div className="book-details__copy">
          {book.subscriptionRequired && (
            <span className="book-pill book-pill--inline">Premium</span>
          )}
          <h1>{book.title}</h1>
          <p className="book-details__author">{book.author}</p>
          <p className="book-details__subtitle">{book.subTitle}</p>
          <ul className="book-details__meta">
            <li>
              <DetailIcon name="star" />
              {book.averageRating || "—"} ({book.totalRating || 0} ratings)
            </li>
            <li>
              <DetailIcon name="clock" />
              {Number.isFinite(audioDuration)
                ? formatClock(audioDuration)
                : "--:--"}
            </li>
            <li>
              <DetailIcon name="mic" />
              {book.type || (hasAudio ? "Audio & Text" : "Text")}
            </li>
            <li>
              <DetailIcon name="bulb" />
              {book.keyIdeas || 0} Key ideas
            </li>
          </ul>
          <div className="book-details__actions">
            <button
              className="btn btn--dark"
              type="button"
              onClick={startReading}
            >
              <DetailIcon name="book" />
              Read
            </button>
            <button
              className="btn btn--dark"
              type="button"
              onClick={startReading}
            >
              <DetailIcon name="mic" />
              Listen
            </button>
          </div>
          <button
            className="book-details__library"
            type="button"
            disabled={isSaving}
            onClick={handleSaveBook}
          >
            <DetailIcon name="bookmark" />
            {isSaving
              ? "Saving..."
              : isSaved
                ? "Remove from My Library"
                : "Add title to My Library"}
          </button>
          {actionError && <ErrorNotice>{actionError}</ErrorNotice>}
          <h2 className="book-details__heading">What&apos;s it about?</h2>
          {book.tags?.length > 0 && (
            <div className="tag-list">
              {book.tags.map((tag) => (
                <span className="tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          )}
          <p className="book-details__description">{book.bookDescription}</p>
          {book.authorDescription && (
            <>
              <h2 className="book-details__heading">About the author</h2>
              <p className="book-details__description">
                {book.authorDescription}
              </p>
            </>
          )}
        </div>
        <div className="book-details__cover-wrap">
          <BookCover book={book} className="book-details__cover" />
        </div>
      </div>
    </article>
  );
}

function DetailIcon({ name }) {
  const icons = {
    star: (
      <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8L12 3Z" />
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
      </>
    ),
    bulb: (
      <>
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.6 1 1.3 1 2.1h5c0-.8.3-1.5 1-2.1A6 6 0 0 0 12 3Z" />
      </>
    ),
    book: (
      <path d="M12 6c-1.5-1.3-3.7-2-7-2v14c3.3 0 5.5.7 7 2 1.5-1.3 3.7-2 7-2V4c-3.3 0-5.5.7-7 2ZM12 6v14" />
    ),
    bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
  };

  return (
    <svg
      className="detail-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}
