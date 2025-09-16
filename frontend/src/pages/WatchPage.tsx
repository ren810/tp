import { useParams } from "react-router-dom";

export default function WatchPage() {
  const { id } = useParams();
  
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-4">Video Player</h1>
        <p className="text-gray-300">Watching content ID: {id}</p>
        <p className="text-gray-500 mt-2">Video player coming soon...</p>
      </div>
    </div>
  );
}