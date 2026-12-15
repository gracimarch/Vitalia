import { notFound } from 'next/navigation';
import AvataresClient from './avatares-client';

export default function AvataresPlaygroundPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <AvataresClient />;
}
