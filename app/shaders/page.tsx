import { notFound } from 'next/navigation';
import ShadersClient from './shaders-client';

export default function ShadersPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <ShadersClient />;
}
