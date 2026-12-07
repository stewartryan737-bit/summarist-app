const BOOKS_API = "https://us-central1-summaristt.cloudfunctions.net";

export async function fetchBooks(status, signal) {
  const response = await fetch(
    `${BOOKS_API}/getBooks?status=${encodeURIComponent(status)}`,
    { signal, cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Books could not be loaded (HTTP ${response.status}).`);
  }

  const data = await response.json();
  const books = Array.isArray(data) ? data : data ? [data] : [];

  return books.filter((book) => book && book.id && book.title);
}

export async function fetchBook(id, signal) {
  const response = await fetch(
    `${BOOKS_API}/getBook?id=${encodeURIComponent(id)}`,
    { signal, cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`This book could not be loaded (HTTP ${response.status}).`);
  }

  const data = await response.json();
  const book = data?.book || data;

  if (!book || !book.id || !book.title) {
    throw new Error("The book service returned an unexpected response.");
  }

  return book;
}

export async function searchBooks(search, signal) {
  const response = await fetch(
    `${BOOKS_API}/getBooksByAuthorOrTitle?search=${encodeURIComponent(search)}`,
    { signal, cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Search could not be completed (HTTP ${response.status}).`);
  }

  const data = await response.json();
  const books = Array.isArray(data) ? data : data ? [data] : [];

  return books.filter((book) => book && book.id && book.title);
}
