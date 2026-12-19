import toast from 'react-hot-toast';

export async function requestPwaInstall(pwaInstall) {
  if (pwaInstall.isInstalled) {
    toast('Kids Durbar is already installed on this device.');
    return;
  }

  if (pwaInstall.canPromptPwa) {
    try {
      if (await pwaInstall.installPwa()) {
        toast.success('Kids Durbar installed successfully!');
        return;
      }
      toast('Installation was cancelled.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The app could not be installed.');
    }
    return;
  }

  toast.error('Direct installation is not available in this browser.');
}
