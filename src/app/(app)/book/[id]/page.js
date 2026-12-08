import { BookDetails } from "./book-details";

export default async function BookPage({ params }) {
  const { id } = await params;

  return <BookDetails bookId={decodeURIComponent(id)} />;
}
