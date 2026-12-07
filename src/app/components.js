"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { searchBooks } from "../lib/books";
import { useAuth } from "./providers";

function NavIcon({ children }) {
  return (
    <span className="sidebar__icon" aria-hidden="true">
      {children}
    </span>
  );
}

function SidebarLink({ href, icon, children, active, onClick }) {
  return (
    <Link
      href={href}
      className={`sidebar__link${active ? " sidebar__link--active" : ""}`}
      onClick={onClick}
    >
      <NavIcon>{icon}</NavIcon>
      <span>{children}</span>
    </Link>
  );
}

function DisabledSidebarItem({ icon, children }) {
  return (
    <button className="sidebar__link sidebar__link--disabled" type="button" disabled>
      <NavIcon>{icon}</NavIcon>
      <span>{children}</span>
    </button>
  );
}

export function Sidebar({ pathname, onNavigate, isOpen }) {
  const { user, openAuthModal, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");

    try {
      await logout();
    } catch (error) {
      setLogoutError(`You could not be logged out: ${error.message}`);
    }
  }

  return (
    <aside className={`sidebar${isOpen ? " sidebar--mobile-open" : ""}`}>
      <Link href="/for-you" className="sidebar__brand" onClick={onNavigate}>
        <Image
          src="/images/summarist-logo.png"
          alt="Summarist"
          width={165}
          height={38}
          priority
        />
      </Link>
      <nav className="sidebar__nav" aria-label="Main navigation">
        <SidebarLink href="/for-you" icon="⌂" active={pathname === "/for-you"} onClick={onNavigate}>
          For you
        </SidebarLink>
        <SidebarLink
          href="/library"
          icon="▤"
          active={pathname === "/library"}
          onClick={onNavigate}
        >
          Library
        </SidebarLink>
        <DisabledSidebarItem icon="✧">Highlights</DisabledSidebarItem>
        <DisabledSidebarItem icon="⌕">Search</DisabledSidebarItem>
        <SidebarLink
          href="/settings"
          icon="⚙"
          active={pathname === "/settings"}
          onClick={onNavigate}
        >
          Settings
        </SidebarLink>
        <DisabledSidebarItem icon="?">Help &amp; Support</DisabledSidebarItem>
      </nav>
      {logoutError && (
        <p className="form-message form-message--error" role="alert">
          {logoutError}
        </p>
      )}
      {user ? (
        <button className="sidebar__link sidebar__signout" type="button" onClick={handleLogout}>
          <NavIcon>↪</NavIcon>
          <span>Log out</span>
        </button>
      ) : (
        <button
          className="sidebar__link sidebar__signout"
          type="button"
          onClick={() => openAuthModal("/for-you")}
        >
          <NavIcon>↪</NavIcon>
          <span>Log in</span>
        </button>
      )}
    </aside>
  );
}

export function SearchBar() {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    const value = search.trim();

    if (!value) {
      return undefined;
    }

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const books = await searchBooks(value, controller.signal);
        setResults(books);
      } catch (error) {
        if (!controller.signal.aborted) {
          setResults([]);
          setErrorMessage(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  function openBook(bookId) {
    setSearch("");
    setResults([]);
    router.push(`/book/${bookId}`);
  }

  function handleSearchChange(event) {
    const value = event.target.value;
    setSearch(value);

    if (!value.trim()) {
      setResults([]);
      setErrorMessage("");
      setIsLoading(false);
    }
  }

  return (
    <div className="search-box">
      <label className="search-box__label" htmlFor="book-search">
        Search books
      </label>
      <span className="search-box__icon" aria-hidden="true">⌕</span>
      <input
        id="book-search"
        type="search"
        value={search}
        onChange={handleSearchChange}
        placeholder="Search by title or author"
        autoComplete="off"
      />
      {search.trim() && (
        <div className="search-results" role="listbox" aria-label="Search results">
          {isLoading && <p className="search-results__message">Searching books...</p>}
          {errorMessage && (
            <p className="search-results__message form-message--error" role="alert">
              {errorMessage}
            </p>
          )}
          {!isLoading && !errorMessage && results.length === 0 && (
            <p className="search-results__message">No matching books found.</p>
          )}
          {results.map((book) => (
            <button
              key={book.id}
              className="search-result"
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => openBook(book.id)}
            >
              <span className="search-result__title">{book.title}</span>
              <span className="search-result__author">{book.author}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppFrame({ pathname, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="app-shell">
      <Sidebar
        pathname={pathname}
        isOpen={mobileMenuOpen}
        onNavigate={() => setMobileMenuOpen(false)}
      />
      <div className="app-main">
        <header className="app-header">
          <button
            className="mobile-menu-button"
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
          >
            {mobileMenuOpen ? "×" : "☰"}
          </button>
          <SearchBar />
          {user && (
            <span className="app-header__account">
              {user.isAnonymous ? "Guest account" : user.email}
            </span>
          )}
        </header>
        {mobileMenuOpen && (
          <div
            className="mobile-menu-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            role="presentation"
          />
        )}
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}

export function BookCover({ book, className = "" }) {
  if (!book?.imageLink) {
    return <div className={`book-cover book-cover--empty ${className}`} />;
  }

  return (
    <div className={`book-cover ${className}`}>
      <Image
        src={book.imageLink}
        alt={`Cover of ${book.title}`}
        fill
        sizes="(max-width: 700px) 36vw, 170px"
      />
    </div>
  );
}

export function BookCard({ book }) {
  return (
    <Link className="book-card" href={`/book/${book.id}`}>
      <span className="book-card__cover-wrap">
        <BookCover book={book} />
        {book.subscriptionRequired && (
          <span className="book-pill">Premium</span>
        )}
      </span>
      <span className="book-card__title">{book.title}</span>
      <span className="book-card__author">{book.author}</span>
      <span className="book-card__rating">
        <span aria-hidden="true">★</span> {book.averageRating || "—"}
      </span>
    </Link>
  );
}

export function BookRow({ title, books }) {
  if (!books.length) {
    return null;
  }

  return (
    <section className="book-section">
      <div className="book-section__heading">
        <h2>{title}</h2>
        <span>{books.length} titles</span>
      </div>
      <div className="book-row">
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </section>
  );
}

export function BookSkeleton({ count = 4 }) {
  return (
    <div className="book-row" aria-label="Loading books">
      {Array.from({ length: count }, (_, index) => (
        <div className="book-skeleton" key={index}>
          <div className="skeleton book-skeleton__cover" />
          <div className="skeleton book-skeleton__line" />
          <div className="skeleton book-skeleton__line book-skeleton__line--short" />
        </div>
      ))}
    </div>
  );
}

export function LoadingPage({ title = "Loading your books..." }) {
  return (
    <div className="loading-page" role="status">
      <span className="loading-spinner" />
      <span>{title}</span>
    </div>
  );
}

export function ErrorNotice({ children }) {
  return (
    <p className="notice notice--error" role="alert">
      {children}
    </p>
  );
}
