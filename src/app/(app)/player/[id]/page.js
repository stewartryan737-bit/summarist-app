import { Player } from "./player";

export default async function PlayerPage({ params }) {
  const { id } = await params;

  return <Player bookId={decodeURIComponent(id)} />;
}
