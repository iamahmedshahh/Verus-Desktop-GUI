import { getApiData } from '../../callCreator'
import {
  API_PREVIEW_REMOVE_CONNECTED_APP,
  API_REMOVE_CONNECTED_APP,
  NATIVE,
  POST
} from '../../../constants/componentConstants'

export const removeConnectedApp = async (
  preview = true,
  chainTicker,
  identity,
  appID,
  delegateID,
  networkFee,
  storageID
) => {
  try {
    return await getApiData(
      NATIVE,
      preview ? API_PREVIEW_REMOVE_CONNECTED_APP : API_REMOVE_CONNECTED_APP,
      preview
        ? { chainTicker, identity, appID, delegateID, storageID }
        : { chainTicker, identity, appID, delegateID, storageID, networkFee },
      POST,
      true
    );
  } catch (e) {
    throw e
  }
};
