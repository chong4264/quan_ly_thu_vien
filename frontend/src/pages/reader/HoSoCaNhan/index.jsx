import HoSoDocGia from './HoSoDocGia';
import { useAuth } from '../../../context/auth';

export default function HoSoCaNhanPage() {
  const { isStaff } = useAuth();
  return <main className={`min-h-screen bg-surface text-on-surface ${isStaff ? 'pt-16' : 'pt-[108px]'}`}><HoSoDocGia /></main>;
}
