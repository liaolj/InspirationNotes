import { ref } from 'vue';

type NetworkType = UniApp.NetworkType;

type NetworkStatus = {
  isConnected: boolean;
  networkType: NetworkType;
};

const networkStatus = ref<NetworkStatus>({
  isConnected: true,
  networkType: 'unknown'
});

export function useNetworkStatus() {
  const updateStatus = (res: UniApp.OnNetworkStatusChangeSuccessCallbackResult) => {
    networkStatus.value = {
      isConnected: res.isConnected,
      networkType: res.networkType
    };
  };

  uni.getNetworkType({
    success(res) {
      networkStatus.value = {
        isConnected: res.networkType !== 'none',
        networkType: res.networkType
      };
    }
  });

  uni.onNetworkStatusChange(updateStatus);

  return {
    networkStatus
  };
}

export function isNetworkAvailable() {
  return networkStatus.value.isConnected;
}
