import Link from "next/link";
export default function Home() {
  return (<>
    <h1 className="text-3xl font-bold">Swap books with other readers</h1>
    <p>List the books you've finished and trade them for ones you want.</p>
    <Link href="/books" className="underline">Browse books</Link>
  </>);
}
