"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fetchBook, fetchBooks } from "../lib/books";
import { AppFrame, BookCard, BookCover, BookRow, BookSkeleton, ErrorNotice, LoadingPage } from "./components";
import { useAuth } from "./providers";

function LandingRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/for-you");
  }, [router]);

  return <LoadingPage />;
}

function ForYouScreen() {
  const [selectedBook, setSelectedBook] = useState(null);
  const [recommendedBooks, setRecommendedBooks] = useState([]);
  const [suggestedBooks, setSuggestedBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const [selected, recommended, suggested] = await Promise.all([
          fetchBooks("selected", controller.signal),
          fetchBooks("recommended", controller.signal),
          fetchBooks("suggested", controller.signal),
        ]);
        setSelectedBook(selected[0] || null);
        setRecommendedBooks(recommended);
        setSuggestedBooks(suggested);
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadBooks();
    return () => controller.abort();
  }, []);

  return (
    <div className="screen screen--for-you">
      <div className="screen-heading">
        <p className="eyebrow">Good morning</p>
        <h1>What will you learn today?</h1>
        <p>Explore bite-sized ideas from books you can read or listen to.</p>
      </div>

      {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}

      {isLoading ? (
        <>
          <div className="skeleton featured-skeleton" />
          <BookSkeleton />
          <BookSkeleton />
        </>
      ) : (
        <>
          {selectedBook && (
            <section className="featured-book">
              <div className="featured-book__copy">
                <p className="eyebrow">Featured title</p>
                <h2>{selectedBook.title}</h2>
                <p className="featured-book__subtitle">
                  {selectedBook.subTitle}
                </p>
                <p className="featured-book__author">
                  {selectedBook.author}
                </p>
                <p className="featured-book__summary">
                  {selectedBook.bookDescription}
                </p>
                <Link className="btn featured-book__button" href={`/book/${selectedBook.id}`}>
                  Explore this book
                </Link>
              </div>
              <Link
                className="featured-book__cover-link"
                href={`/book/${selectedBook.id}`}
                aria-label={`View ${selectedBook.title}`}
              >
                <BookCover book={selectedBook} className="featured-book__cover" />
                {selectedBook.subscriptionRequired && (
                  <span className="book-pill">Premium</span>
                )}
              </Link>
            </section>
          )}
          {!selectedBook && (
            <p className="notice">There is no featured book right now.</p>
          )}
          <BookRow title="Recommended for you" books={recommendedBooks} />
          <BookRow title="Suggested for you" books={suggestedBooks} />
        </>
      )}
    </div>
  );
}

function BookDetailsScreen({ bookId }) {
  const { user, openAuthModal, saveBook, savedBookIds, isPremium } = useAuth();
  const router = useRouter();
  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const result = await fetchBook(bookId, controller.signal);
        setBook(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadBook();
    return () => controller.abort();
  }, [bookId]);

  if (isLoading) {
    return <LoadingPage title="Loading book details..." />;
  }

  if (errorMessage || !book) {
    return (
      <div className="screen">
        <ErrorNotice>{errorMessage || "This book could not be found."}</ErrorNotice>
        <Link className="text-link" href="/for-you">Back to For you</Link>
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

  return (
    <article className="screen book-details">
      <Link className="back-link" href="/for-you">← Back to For you</Link>
      <div className="book-details__top">
        <BookCover book={book} className="book-details__cover" />
        <div className="book-details__copy">
          {book.subscriptionRequired && (
            <span className="book-pill book-pill--inline">Premium</span>
          )}
          <p className="eyebrow">{book.type || "Book summary"}</p>
          <h1>{book.title}</h1>
          <p className="book-details__subtitle">{book.subTitle}</p>
          <p className="book-details__author">By {book.author}</p>
          <p className="book-details__rating">
            <span aria-hidden="true">★</span> {book.averageRating || "—"} from{" "}
            {book.totalRating || 0} ratings
          </p>
          <p className="book-details__description">{book.bookDescription}</p>
          <div className="book-details__actions">
            <button className="btn" type="button" onClick={startReading}>
              {book.type?.toLowerCase().includes("audio") ? "Listen now" : "Read summary"}
            </button>
            <button
              className="btn btn--secondary"
              type="button"
              disabled={isSaving}
              onClick={handleSaveBook}
            >
              {isSaving
                ? "Saving..."
                : savedBookIds.includes(book.id)
                  ? "Remove from My Library"
                  : "Add title to My Library"}
            </button>
          </div>
          {actionError && <ErrorNotice>{actionError}</ErrorNotice>}
        </div>
      </div>
      <div className="book-details__more">
        {book.tags?.length > 0 && (
          <div className="tag-list">
            {book.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
          </div>
        )}
        <section>
          <h2>About this book</h2>
          <p>{book.bookDescription}</p>
        </section>
        {book.authorDescription && (
          <section>
            <h2>About the author</h2>
            <p>{book.authorDescription}</p>
          </section>
        )}
        {book.keyIdeas && (
          <p className="book-details__key-ideas">
            <strong>{book.keyIdeas}</strong> key ideas in this summary
          </p>
        )}
      </div>
    </article>
  );
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function PlayerScreen({ bookId }) {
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
    const controller = new AbortController();

    async function loadBook() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        setBook(await fetchBook(bookId, controller.signal));
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadBook();
    return () => controller.abort();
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
      setPlayerError(`Your finished-book status could not be saved: ${error.message}`);
    }
  }

  if (isLoading) {
    return <LoadingPage title="Preparing your book..." />;
  }

  if (errorMessage || !book) {
    return <ErrorNotice>{errorMessage || "This book could not be found."}</ErrorNotice>;
  }

  if (!user) {
    return (
      <div className="access-message">
        <h1>Log in to continue</h1>
        <p>Sign in to listen to this book and keep track of your progress.</p>
        <button className="btn" onClick={() => openAuthModal(`/player/${book.id}`)}>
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
        <Link className="btn" href="/choose-plan">See plans</Link>
      </div>
    );
  }

  return (
    <div className="screen player-screen">
      <Link className="back-link" href={`/book/${book.id}`}>← Back to book</Link>
      <div className="player-screen__book">
        <BookCover book={book} className="player-screen__cover" />
        <div>
          <p className="eyebrow">Now playing</p>
          <h1>{book.title}</h1>
          <p>{book.author}</p>
        </div>
      </div>
      {book.audioLink ? (
        <>
          <audio
            ref={audioRef}
            src={book.audioLink}
            preload="metadata"
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
            onEnded={handleAudioEnded}
            onPause={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onError={() => setPlayerError("This book's audio could not be loaded.")}
          />
          <div className="audio-player">
            <div className="audio-player__controls">
              <button type="button" aria-label="Skip back 15 seconds" onClick={() => skipAudio(-15)}>
                −15
              </button>
              <button
                className="audio-player__play"
                type="button"
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
                onClick={togglePlayback}
              >
                {isPlaying ? "Ⅱ" : "▶"}
              </button>
              <button type="button" aria-label="Skip forward 15 seconds" onClick={() => skipAudio(15)}>
                +15
              </button>
            </div>
            <div className="audio-player__timeline">
              <span>{formatTime(currentTime)}</span>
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
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </>
      ) : (
        <p className="notice">Audio is not available for this title.</p>
      )}
      {playerError && <ErrorNotice>{playerError}</ErrorNotice>}
      <section className="player-summary">
        <h2>Summary</h2>
        <p>{book.summary || "A written summary is not available for this book."}</p>
      </section>
    </div>
  );
}

function PricingScreen() {
  const { user, openAuthModal, isPremium, subscriptionPlan } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState("premium");
  const [errorMessage, setErrorMessage] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  async function startCheckout() {
    setErrorMessage("");

    if (!user) {
      openAuthModal("/choose-plan");
      return;
    }

    setIsCheckingOut(true);

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: selectedPlan }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Checkout could not be started.");
      }

      if (!result.url) {
        throw new Error("Stripe did not return a checkout link.");
      }

      window.location.assign(result.url);
    } catch (error) {
      setErrorMessage(error.message);
      setIsCheckingOut(false);
    }
  }

  return (
    <div className="pricing-page">
      <header className="pricing-header">
        <Link href="/for-you" aria-label="Back to Summarist">
          <Image
            src="/images/summarist-logo.png"
            alt="Summarist"
            width={165}
            height={38}
          />
        </Link>
        <Link className="text-link" href="/settings">My account</Link>
      </header>
      <section className="pricing-intro">
        <p className="eyebrow">Choose your plan</p>
        <h1>Build a reading habit that sticks.</h1>
        <p>Get the key ideas from great books in just a few minutes.</p>
      </section>
      {isPremium && (
        <p className="notice notice--success">
          You already have {subscriptionPlan === "premium-plus" ? "Premium Plus" : "Premium"}.
        </p>
      )}
      <div className="pricing-switch" role="group" aria-label="Billing frequency">
        <button
          className={selectedPlan === "premium" ? "is-selected" : ""}
          type="button"
          onClick={() => setSelectedPlan("premium")}
        >
          Monthly
        </button>
        <button
          className={selectedPlan === "premium-plus" ? "is-selected" : ""}
          type="button"
          onClick={() => setSelectedPlan("premium-plus")}
        >
          Annual <span>7-day free trial</span>
        </button>
      </div>
      <section className="pricing-card">
        <div className="pricing-card__heading">
          <div>
            <p className="eyebrow">
              {selectedPlan === "premium" ? "Premium" : "Premium Plus"}
            </p>
            <h2>{selectedPlan === "premium" ? "$9.99" : "$99.99"}</h2>
            <p>{selectedPlan === "premium" ? "per month" : "per year, after your free trial"}</p>
          </div>
          <span className="pricing-card__badge">
            {selectedPlan === "premium" ? "Monthly plan" : "Best value"}
          </span>
        </div>
        <ul className="plan-features">
          <li>Unlimited book summaries</li>
          <li>Read or listen anytime</li>
          <li>Save titles to your library</li>
          <li>New ideas added regularly</li>
        </ul>
        {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}
        <button
          className="btn pricing-card__button"
          type="button"
          disabled={isCheckingOut || isPremium}
          onClick={startCheckout}
        >
          {isCheckingOut
            ? "Opening secure checkout..."
            : isPremium
              ? "You are already subscribed"
              : selectedPlan === "premium-plus"
                ? "Start your 7-day free trial"
                : "Choose monthly plan"}
        </button>
        <p className="pricing-card__fine-print">
          Secure checkout is handled by Stripe. You can review the terms before confirming.
        </p>
      </section>
      <section className="pricing-faq">
        <h2>Frequently asked questions</h2>
        <details>
          <summary>What happens after my 7-day free trial?</summary>
          <p>Your annual Premium Plus subscription begins after the trial. Stripe shows the exact charge before you confirm.</p>
        </details>
        <details>
          <summary>Can I listen to books as well as read?</summary>
          <p>Yes. Premium includes both audio and written summaries for available titles.</p>
        </details>
        <details>
          <summary>How do I cancel?</summary>
          <p>You can manage or cancel your subscription through the billing portal configured in your Stripe account.</p>
        </details>
      </section>
      <p className="pricing-footer">
        {user ? `Signed in as ${user.isAnonymous ? "Guest" : user.email}` : "Sign in before choosing a plan."}
      </p>
    </div>
  );
}

function SettingsScreen() {
  const { user, authLoading, openAuthModal, subscription, subscriptionPlan, firebaseError } = useAuth();
  const checkout = useSearchParams().get("checkout");

  if (authLoading) {
    return <LoadingPage title="Loading your account..." />;
  }

  if (!user) {
    return (
      <div className="screen settings-logged-out">
        <Image
          src="/images/security-illustration.png"
          alt=""
          width={300}
          height={260}
        />
        <h1>Your account settings</h1>
        <p>Log in to see your subscription and account details.</p>
        <button className="btn" onClick={() => openAuthModal("/settings")}>Log in</button>
        {firebaseError && <ErrorNotice>{firebaseError}</ErrorNotice>}
      </div>
    );
  }

  return (
    <div className="screen settings-screen">
      <div className="screen-heading">
        <p className="eyebrow">Your account</p>
        <h1>Settings</h1>
        <p>Manage your Summarist account and subscription.</p>
      </div>
      {checkout === "success" && (
        <p className="notice notice--success">
          Checkout completed. Your plan will update as soon as Stripe confirms it.
        </p>
      )}
      {checkout === "canceled" && (
        <p className="notice">Checkout was canceled. You have not been charged.</p>
      )}
      {firebaseError && <ErrorNotice>{firebaseError}</ErrorNotice>}
      <section className="settings-card">
        <h2>Subscription</h2>
        <div className="settings-card__row">
          <div>
            <p className="muted-copy">Current plan</p>
            <p className="settings-card__value">
              {subscriptionPlan === "premium-plus"
                ? "Premium Plus"
                : subscriptionPlan === "premium"
                  ? "Premium"
                  : "Basic"}
            </p>
          </div>
          <span className={`status-pill${subscription?.status ? " status-pill--active" : ""}`}>
            {subscription?.status || "No active subscription"}
          </span>
        </div>
        {subscription?.currentPeriodEnd && (
          <p className="settings-card__note">
            Current period ends {new Date(subscription.currentPeriodEnd).toLocaleDateString()}.
          </p>
        )}
        {subscriptionPlan === "basic" && (
          <Link className="btn settings-card__button" href="/choose-plan">
            Upgrade your plan
          </Link>
        )}
      </section>
      <section className="settings-card">
        <h2>Account details</h2>
        <p className="muted-copy">Email address</p>
        <p className="settings-card__value">
          {user.isAnonymous ? "Guest account" : user.email}
        </p>
        <p className="settings-card__note">
          {user.isAnonymous
            ? "Create an account to keep your library when you switch devices."
            : "Your account is secured by Firebase Authentication."}
        </p>
      </section>
    </div>
  );
}

function LibraryScreen() {
  const { user, authLoading, openAuthModal, savedBooks, finishedBooks } = useAuth();

  if (authLoading) {
    return <LoadingPage title="Loading your library..." />;
  }

  if (!user) {
    return (
      <div className="screen empty-library">
        <h1>Your library is waiting</h1>
        <p>Log in to save books and keep track of what you have finished.</p>
        <button className="btn" onClick={() => openAuthModal("/library")}>Log in</button>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="screen-heading">
        <p className="eyebrow">Your reading space</p>
        <h1>My Library</h1>
        <p>Saved titles and books you have finished.</p>
      </div>
      <LibraryBookList title="Saved books" books={savedBooks} emptyMessage="Books you save will appear here." />
      <LibraryBookList title="Finished books" books={finishedBooks} emptyMessage="Finished audio books will appear here." />
    </div>
  );
}

function LibraryBookList({ title, books, emptyMessage }) {
  return (
    <section className="book-section library-section">
      <div className="book-section__heading"><h2>{title}</h2></div>
      {books.length ? (
        <div className="book-row">
          {books.map((book) => <BookCard key={book.id} book={book} />)}
        </div>
      ) : (
        <p className="empty-copy">{emptyMessage}</p>
      )}
    </section>
  );
}

function NotFoundScreen() {
  return (
    <div className="screen not-found">
      <h1>We could not find that page</h1>
      <p>Try returning to your book recommendations.</p>
      <Link className="btn" href="/for-you">Go to For you</Link>
    </div>
  );
}

function RouteContent({ pathname }) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return <LandingRedirect />;
  }

  if (segments[0] === "for-you" && segments.length === 1) {
    return <ForYouScreen />;
  }

  if (segments[0] === "book" && segments[1] && segments.length === 2) {
    return <BookDetailsScreen bookId={decodeURIComponent(segments[1])} />;
  }

  if (segments[0] === "player" && segments[1] && segments.length === 2) {
    return <PlayerScreen bookId={decodeURIComponent(segments[1])} />;
  }

  if (segments[0] === "choose-plan" && segments.length === 1) {
    return <PricingScreen />;
  }

  if (segments[0] === "settings" && segments.length === 1) {
    return <SettingsScreen />;
  }

  if (segments[0] === "library" && segments.length === 1) {
    return <LibraryScreen />;
  }

  return <NotFoundScreen />;
}

export default function AppScreen() {
  const pathname = usePathname();
  const isPricingPage = pathname === "/choose-plan";
  const page = <RouteContent pathname={pathname} />;

  if (isPricingPage) {
    return page;
  }

  return <AppFrame pathname={pathname}>{page}</AppFrame>;
}
