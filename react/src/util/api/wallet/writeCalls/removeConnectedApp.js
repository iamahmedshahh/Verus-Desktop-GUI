import { getApiData } from '../../callCreator'
import {
  API_PREVIEW_REMOVE_CONNECTED_APP,
  API_REMOVE_CONNECTED_APP,
  NATIVE,
  POST
} from '../../../constants/componentConstants'

export const removeConnectedApp = async (
  preview = true,
  identity,
  appID,
  delegateID,
  networkFee
) => {
  try {
    return await getApiData(
      NATIVE,
      preview ? API_PREVIEW_REMOVE_CONNECTED_APP : API_REMOVE_CONNECTED_APP,
      preview
        ? { identity, appID, delegateID }
        : { identity, appID, delegateID, networkFee },
      POST,
      true
    );
  } catch (e) {
    throw e
  }
};
