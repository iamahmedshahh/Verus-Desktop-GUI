import React from 'react';
import { connect } from 'react-redux';
import {
  ConnectedAppsRender,
} from './connectedApps.render';
import {
  API_SUCCESS
} from "../../../../../util/constants/componentConstants";
import {
  openTextDialog,
  closeTextDialog
} from '../../../../../actions/actionDispatchers';
import { listConnectedApps, removeConnectedApp } from '../../../../../util/api/wallet/walletCalls';

const pendingRevocations = new Map()

const REVOKE_TEXT = {
  app: {
    removed: ["Already Revoked", "This app instance is no longer approved."],
    title: "Revoke this app instance?",
    button: "Revoke instance",
    body: (identity, app) =>
      `${app.delegateName} will no longer be approved to represent ${app.appName} in wallet requests for ${identity.name}@. Other instances stay approved. Shared storage access is managed separately.`,
    submitted: "Revocation Submitted",
    done: "This app instance is no longer approved.",
    sent: txid =>
      `Revocation submitted (${txid}). The instance stays listed until it confirms; refresh to check.`
  },
  storage: {
    removed: ["Already Removed", "Apps no longer have access to this storage."],
    title: "Remove app access?",
    button: "Remove app access",
    body: (identity, storage) =>
      `${storage.name} will become fully controlled by your wallet. All apps using this storage will lose signing access, and approvals that depend on it will be removed. Previously shared data cannot be taken back.`,
    submitted: "Removal Submitted",
    done: "Apps no longer have access to this storage.",
    sent: txid =>
      `Removal submitted (${txid}). The storage stays listed until it confirms; refresh to check.`
  }
}

class ConnectedApps extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      loading: false,
      chainTicker: null,
      identities: [],
      error: null,
      busyApp: null
    }

    this.showAlert = this.showAlert.bind(this)
    this.refresh = this.refresh.bind(this)
    this.appKey = this.appKey.bind(this)
    this.storageTarget = this.storageTarget.bind(this)
    this.revoking = this.revoking.bind(this)
    this.clearConfirmedRevocations = this.clearConfirmedRevocations.bind(this)
    this.confirmRevoke = this.confirmRevoke.bind(this)
    this.revoke = this.revoke.bind(this)
  }

  componentDidMount() {
    this.refresh()
  }

  showAlert(title, message) {
    openTextDialog(closeTextDialog, [{ title: "OK", onClick: closeTextDialog }], message, title)
  }

  appKey(identity, target) {
    return target.storageID != null
      ? `${identity.identityID}:storage:${target.storageID}`
      : `${identity.identityID}:${target.appID}:${target.delegateID}`
  }

  storageTarget(storage) {
    return { storageID: storage.identityID, name: storage.name }
  }

  revoking(identity, app) {
    return pendingRevocations.has(this.appKey(identity, app))
  }

  clearConfirmedRevocations(identities) {
    const unread = new Set(
      identities.filter(identity => identity.problems.length > 0).map(identity => identity.identityID)
    )
    const listed = new Set(
      identities.flatMap(identity => [
        ...identity.apps.map(app => this.appKey(identity, app)),
        ...(identity.storage || []).map(storage =>
          this.appKey(identity, this.storageTarget(storage))
        )
      ])
    )

    for (const key of pendingRevocations.keys()) {
      if (!listed.has(key) && !unread.has(key.split(':')[0])) pendingRevocations.delete(key)
    }
  }

  async refresh() {
    if (this.state.loading) return

    this.setState({ loading: true, error: null })

    try {
      const res = await listConnectedApps()
      if (res.msg !== API_SUCCESS) throw new Error(res.result)

      this.clearConfirmedRevocations(res.result.identities)
      this.setState({ chainTicker: res.result.chainTicker, identities: res.result.identities })
    } catch (e) {
      this.setState({ error: e.message || "Unable to read connected apps." })
    }

    this.setState({ loading: false })
  }

  async confirmRevoke(identity, app) {
    if (this.state.busyApp != null || this.revoking(identity, app)) return

    const text = app.storageID != null ? REVOKE_TEXT.storage : REVOKE_TEXT.app

    this.setState({ busyApp: this.appKey(identity, app) })

    try {
      const res = await removeConnectedApp(
        true,
        this.state.chainTicker,
        identity.identityID,
        app.appID,
        app.delegateID,
        undefined,
        app.storageID
      )
      if (res.msg !== API_SUCCESS) throw new Error(res.result)

      if (res.result.removed) {
        this.showAlert(...text.removed)
        this.setState({ busyApp: null }, this.refresh)
        return
      }

      openTextDialog(
        closeTextDialog,
        [
          {
            title: "Cancel",
            onClick: closeTextDialog
          },
          {
            title: text.button,
            onClick: () => {
              closeTextDialog()
              this.revoke(identity, app, res.result.label)
            }
          }
        ],
        `${text.body(identity, app)} Network fee: ${res.result.label}.`,
        text.title
      )
    } catch (e) {
      this.showAlert("Unable to Revoke", e.message)
    }

    this.setState({ busyApp: null })
  }

  async revoke(identity, app, networkFee) {
    if (this.state.busyApp != null || this.revoking(identity, app)) return

    const text = app.storageID != null ? REVOKE_TEXT.storage : REVOKE_TEXT.app

    this.setState({ busyApp: this.appKey(identity, app) })

    try {
      const res = await removeConnectedApp(
        false,
        this.state.chainTicker,
        identity.identityID,
        app.appID,
        app.delegateID,
        networkFee,
        app.storageID
      )
      if (res.msg !== API_SUCCESS) throw new Error(res.result)
      if (res.result.txid != null) pendingRevocations.set(this.appKey(identity, app), res.result.txid)

      this.showAlert(
        text.submitted,
        res.result.txid == null ? text.done : text.sent(res.result.txid)
      )
    } catch (e) {
      this.showAlert("Unable to Revoke", e.message)
    }

    this.setState({ busyApp: null }, this.refresh)
  }

  render() {
    return ConnectedAppsRender.call(this);
  }
}

const mapStateToProps = () => {
  return {};
};

export default connect(mapStateToProps)(ConnectedApps);
