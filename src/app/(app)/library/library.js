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
    <div className="screen">
      <div className="screen-heading">
        <p className="eyebrow">Your reading space</p>
        <h1>My Library</h1>
        <p>Saved titles and books you have finished.</p>
      </div>
      <LibraryBookList
        title="Saved books"
        books={savedBooks}
        emptyMessage="Books you save will appear here."
      />
      <LibraryBookList
        title="Finished books"
        books={finishedBooks}
        emptyMessage="Finished audio books will appear here."
      />
    </div>
  );
}

function LibraryBookList({ title, books, emptyMessage }) {
  return (
    <section className="book-section library-section">
      <div className="book-section__heading">
        <h2>{title}</h2>
      </div>
      {books.length ? (
        <div className="book-row">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <p className="empty-copy">{emptyMessage}</p>
      )}
    </section>
  );
}
