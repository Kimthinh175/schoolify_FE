import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  LEGAL_POLICY_SLUGS,
  getLegalPolicyBySlug,
} from '@/data/legal-policies';
import { LegalDocumentView } from '@/components/features/legal/LegalDocumentView';

export function generateStaticParams() {
  return LEGAL_POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = getLegalPolicyBySlug(slug);

  if (!policy) {
    return {
      title: 'Không tìm thấy văn bản chính sách | Schoolify',
    };
  }

  return {
    title: `${policy.title} | Schoolify`,
    description: policy.metaDescription,
    openGraph: {
      title: `${policy.title} | Schoolify`,
      description: policy.metaDescription,
      type: 'article',
      url: `https://schoolify.top/chinh-sach/${policy.slug}`,
    },
  };
}

export default async function LegalPolicyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = getLegalPolicyBySlug(slug);

  if (!policy) {
    notFound();
  }

  return <LegalDocumentView policy={policy} />;
}
