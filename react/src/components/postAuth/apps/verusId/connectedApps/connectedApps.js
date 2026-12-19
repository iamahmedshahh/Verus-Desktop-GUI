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

  appKey(identity, app) {
    return `${identity.identityID}:${app.appID}:${app.delegateID}`
  }

  revoking(identity, app) {
    return pendingRevocations.has(this.appKey(identity, app))
  }

  clearConfirmedRevocations(identities) {
    const unread = new Set(
      identities.filter(identity => identity.problems.length > 0).map(identity => identity.identityID)
    )
    const listed = new Set(
      identities.flatMap(identity => identity.apps.map(app => this.appKey(identity, app)))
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

    this.setState({ busyApp: this.appKey(identity, app) })

    try {
      const res = await removeConnectedApp(
        true,
        this.state.chainTicker,
        identity.identityID,
        app.appID,
        app.delegateID
      )
      if (res.msg !== API_SUCCESS) throw new Error(res.result)

      if (res.result.removed) {
        this.showAlert("Already Revoked", "This app instance is no longer approved.")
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
            title: "Revoke instance",
            onClick: () => {
              closeTextDialog()
              this.revoke(identity, app, res.result.label)
            }
          }
        ],
        `${app.delegateName} will no longer be approved to represent ${app.appName} in wallet requests for ${identity.name}@. Other instances stay approved. Network fee: ${res.result.label}.`,
        "Revoke this app instance?"
      )
    } catch (e) {
      this.showAlert("Unable to Revoke", e.message)
    }

    this.setState({ busyApp: null })
  }

  async revoke(identity, app, networkFee) {
    if (this.state.busyApp != null || this.revoking(identity, app)) return

    this.setState({ busyApp: this.appKey(identity, app) })

    try {
      const res = await removeConnectedApp(
        false,
        this.state.chainTicker,
        identity.identityID,
        app.appID,
        app.delegateID,
        networkFee
      )
      if (res.msg !== API_SUCCESS) throw new Error(res.result)
      if (res.result.txid != null) pendingRevocations.set(this.appKey(identity, app), res.result.txid)

      this.showAlert(
        "Revocation Submitted",
        res.result.txid == null
          ? "This app instance is no longer approved."
          : `Revocation submitted (${res.result.txid}). The instance stays listed until it confirms; refresh to check.`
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
