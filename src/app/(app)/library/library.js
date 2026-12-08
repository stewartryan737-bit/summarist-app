"use client";

import { BookCard, LoadingPage } from "@/app/components";
import { useAuth } from "@/app/providers";

export function Library() {
  const { user, authLoading, openAuthModal, savedBooks, finishedBooks } =
    useAuth();

  if (authLoading) {
    return <LoadingPage title="Loading your library..." />;
  }

  if (!user) {
    return (
      <div className="screen empty-library">
        <h1>Your library is waiting</h1>
        <p>Log in to save books and keep track of what you have finished.</p>
        <button className="btn" onClick={() => openAuthModal("/library")}>
          Log in
        </button>
      </div>
    );
  }

  return (
    <div className="screen screen--library">
      <LibraryBookList
        title="Saved Books"
        books={savedBooks}
        emptyTitle="Save your favorite books!"
        emptyMessage="When you save a book, it will appear here."
      />
      <LibraryBookList
        title="Finished"
        books={finishedBooks}
        emptyTitle="Done and dusted!"
        emptyMessage="When you finish a book, you can find it here later."
      />
    </div>
  );
}

function LibraryBookList({ title, books, emptyTitle, emptyMessage }) {
  return (
    <section className="book-section library-section">
      <div className="library-section__heading">
        <h2>{title}</h2>
        <span>
          {books.length} {books.length === 1 ? "item" : "items"}
        </span>
      </div>
      {books.length ? (
        <div className="book-row">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <div className="library-empty">
          <h3>{emptyTitle}</h3>
          <p>{emptyMessage}</p>
        </div>
      )}
    </section>
  );
}
