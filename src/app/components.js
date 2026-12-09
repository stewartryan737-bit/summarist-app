"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { searchBooks } from "../lib/books";
import { useAuth } from "./providers";

function NavIcon({ children }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9M9 20v-6h6v6" />
      </>
    ),
    library: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
    highlights: (
      <>
        <path d="m4 16 10-10 4 4L8 20H4v-4ZM13 7l4 4" />
        <path d="m16 4 2-2 4 4-2 2" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
        <circle cx="12" cy="12" r="8" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 1 1 4.1 1.9c-1 .8-1.6 1.2-1.6 2.6M12 17h.01" />
      </>
    ),
    logout: (
      <>
        <path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10" />
      </>
    ),
  };

  return (
    <span className="sidebar__icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths[children]}
      </svg>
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
    <button
      className="sidebar__link sidebar__link--disabled"
      type="button"
      disabled
    >
      <NavIcon>{icon}</NavIcon>
      <span>{children}</span>
    </button>
  );
}

export function Sidebar({
  pathname,
  onNavigate,
  isOpen,
  readerFontSize,
  setReaderFontSize,
}) {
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
      {isOpen && (
        <button
          className="mobile-menu-button"
          type="button"
          aria-label="Close navigation"
          onClick={onNavigate}
        >
          &times;
        </button>
      )}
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
        <SidebarLink
          href="/for-you"
          icon="home"
          active={pathname === "/for-you"}
          onClick={onNavigate}
        >
          For you
        </SidebarLink>
        <SidebarLink
          href="/library"
          icon="library"
          active={pathname === "/library"}
          onClick={onNavigate}
        >
          My Library
        </SidebarLink>
        <DisabledSidebarItem icon="highlights">Highlights</DisabledSidebarItem>
        <DisabledSidebarItem icon="search">Search</DisabledSidebarItem>
        {pathname.startsWith("/player/") && (
          <div
            className="reader-font-sizes"
            role="group"
            aria-label="Reading font size"
          >
            {[
              { label: "Small", size: "1rem" },
              { label: "Medium", size: "1.125rem" },
              { label: "Large", size: "1.25rem" },
              { label: "Extra large", size: "1.5rem" },
            ].map((option, index) => (
              <button
                key={option.label}
                type="button"
                className="reader-font-sizes__button"
                style={{ fontSize: `${20 + index * 4}px` }}
                aria-label={`${option.label} reading font size`}
                aria-pressed={readerFontSize === option.size}
                onClick={() => setReaderFontSize(option.size)}
              >
                Aa
              </button>
            ))}
          </div>
        )}
        <SidebarLink
          href="/settings"
          icon="settings"
          active={pathname === "/settings"}
          onClick={onNavigate}
        >
          Settings
        </SidebarLink>
        <DisabledSidebarItem icon="help">
          Help &amp; Support
        </DisabledSidebarItem>
      </nav>
      {logoutError && (
        <p className="form-message form-message--error" role="alert">
          {logoutError}
        </p>
      )}
      {user ? (
        <button
          className="sidebar__link sidebar__signout"
          type="button"
          onClick={handleLogout}
        >
          <NavIcon>logout</NavIcon>
          <span>Log out</span>
        </button>
      ) : (
        <button
          className="sidebar__link sidebar__signout"
          type="button"
          onClick={() => openAuthModal("/for-you")}
        >
          <NavIcon>logout</NavIcon>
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
    <div className="search-content">
      <label className="search-box__label" htmlFor="book-search">
        Search books
      </label>
      <span className="search-box__icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <circle cx="10" cy="10" r="6" />
          <path d="m15 15 5 5" />
        </svg>
      </span>
      <input
        id="book-search"
        type="search"
        value={search}
        onChange={handleSearchChange}
        placeholder="Search for books"
        autoComplete="off"
      />
      {search.trim() && (
        <div
          className="search-results"
          role="listbox"
          aria-label="Search results"
        >
          {isLoading && (
            <p className="search-results__message">Searching books...</p>
          )}
          {errorMessage && (
            <p
              className="search-results__message form-message--error"
              role="alert"
            >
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

export function AppFrame({ children }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const [readerFontSize, setReaderFontSize] = useState("1rem");

  return (
    <div id="_next" style={{ "--reader-font-size": readerFontSize }}>
      <Sidebar
        pathname={pathname}
        isOpen={mobileMenuOpen}
        onNavigate={() => setMobileMenuOpen(false)}
        readerFontSize={readerFontSize}
        setReaderFontSize={setReaderFontSize}
      />
      <div className="app-main">
        <header className="search-wrapper">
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

export function BookCard({ book, showSubtitle = false }) {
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
      {showSubtitle && book.subTitle && (
        <span className="book-card__subtitle">{book.subTitle}</span>
      )}
      <span className="book-card__rating">
        <span aria-hidden="true">★</span> {book.averageRating || "—"}
      </span>
    </Link>
  );
}

export function BookRow({ title, books, description }) {
  if (!books.length) {
    return null;
  }

  return (
    <section className="book-section">
      <div className="book-section__heading">
        <h2>{title}</h2>
      </div>
      {description && (
        <p className="book-section__description">{description}</p>
      )}
      <div className="book-row">
        {books.slice(0, 5).map((book) => (
          <BookCard key={book.id} book={book} showSubtitle />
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

const footerGroups = [
  {
    title: "Actions",
    links: ["Summarist Magazine", "Cancel Subscription", "Help", "Contact us"],
  },
  {
    title: "Useful Links",
    links: [
      "Pricing",
      "Summarist Business",
      "Gift Cards",
      "Authors & Publishers",
    ],
  },
  {
    title: "Company",
    links: ["About", "Careers", "Partners", "Code of Conduct"],
  },
  {
    title: "Other",
    links: ["Sitemap", "Legal Notice", "Terms of Service", "Privacy Policies"],
  },
];

export function SiteFooter() {
  return (
    <footer id="footer">
      <div className="container">
        <div className="row">
          <div className="footer__top--wrapper">
            {footerGroups.map((group) => (
              <div className="footer__block" key={group.title}>
                <h2 className="footer__link--title">{group.title}</h2>
                <ul>
                  {group.links.map((link) => (
                    <li className="footer__link--wrapper" key={link}>
                      <span className="footer__link">{link}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="footer__copyright--wrapper">
            <div className="footer__copyright">
              Copyright &copy; 2026 Summarist.
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
