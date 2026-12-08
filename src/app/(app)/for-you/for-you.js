"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchBooks } from "@/lib/books";
import {
  BookCover,
  BookRow,
  BookSkeleton,
  ErrorNotice,
} from "@/app/components";

export function ForYou() {
  const [selectedBook, setSelectedBook] = useState(null);
  const [recommendedBooks, setRecommendedBooks] = useState([]);
  const [suggestedBooks, setSuggestedBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadBooks() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const [selected, recommended, suggested] = await Promise.all([
          fetchBooks("selected"),
          fetchBooks("recommended"),
          fetchBooks("suggested"),
        ]);
        if (ignore) return;
        setSelectedBook(selected[0] || null);
        setRecommendedBooks(recommended);
        setSuggestedBooks(suggested);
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

    loadBooks();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="screen screen--for-you">
      <h1 className="screen-heading">Selected just for you</h1>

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
                <p className="featured-book__subtitle">
                  {selectedBook.subTitle}
                </p>
              </div>
              <Link
                className="featured-book__cover-link"
                href={`/book/${selectedBook.id}`}
                aria-label={`View ${selectedBook.title}`}
              >
                <BookCover
                  book={selectedBook}
                  className="featured-book__cover"
                />
                {selectedBook.subscriptionRequired && (
                  <span className="book-pill">Premium</span>
                )}
              </Link>
              <div className="featured-book__details">
                <h2>{selectedBook.title}</h2>
                <p className="featured-book__author">{selectedBook.author}</p>
                <Link
                  className="featured-book__button"
                  href={`/book/${selectedBook.id}`}
                >
                  <span aria-hidden="true">▶</span>
                  Explore this book
                </Link>
              </div>
            </section>
          )}
          {!selectedBook && (
            <p className="notice">There is no featured book right now.</p>
          )}
          <BookRow
            title="Recommended For You"
            books={recommendedBooks}
            description="We think you'll like these"
          />
          <BookRow
            title="Suggested Books"
            books={suggestedBooks}
            description="Browse those books"
          />
        </>
      )}
    </div>
  );
}
