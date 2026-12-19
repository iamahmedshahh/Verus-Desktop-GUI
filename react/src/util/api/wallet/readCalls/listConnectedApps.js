import { getApiData } from '../../callCreator'
import { API_LIST_CONNECTED_APPS, NATIVE, POST } from '../../../constants/componentConstants'

export const listConnectedApps = async () => {
  try {
    return await getApiData(NATIVE, API_LIST_CONNECTED_APPS, {}, POST, true);
  } catch (e) {
    throw e
  }
};
