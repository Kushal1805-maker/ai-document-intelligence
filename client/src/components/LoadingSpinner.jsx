import TiligonLogo from './TiligonLogo';

const LoadingSpinner = () => {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center transition-colors">
      <div className="text-center">
        <div className="animate-pulse mb-4">
          <TiligonLogo size={48} className="text-gray-900 dark:text-white mx-auto" />
        </div>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white mx-auto"></div>
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Loading Tiligon...</p>
      </div>
    </div>
  );
};

export default LoadingSpinner;