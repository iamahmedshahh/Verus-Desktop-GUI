import React from 'react';
import Button from '@material-ui/core/Button';
import IconButton from '@material-ui/core/IconButton';
import Tooltip from '@material-ui/core/Tooltip';
import CircularProgress from '@material-ui/core/CircularProgress';
import RefreshIcon from '@material-ui/icons/Refresh';
import WalletPaper from '../../../../../containers/WalletPaper/WalletPaper';

export const ConnectedAppsRender = function() {
  const { loading, identities, error, busyApp } = this.state

  return (
    <div
      className="col-md-8 col-lg-9"
      style={{ padding: 16, overflow: "scroll" }}
    >
      <WalletPaper style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h6
            className="card-title"
            style={{ fontSize: 14, margin: 0 }}
          >
            {"Connected Apps"}
          </h6>
          <Tooltip title="Refresh">
            <span>
              <IconButton size="small" onClick={this.refresh} disabled={loading}>
                {loading ? <CircularProgress size={18} /> : <RefreshIcon />}
              </IconButton>
            </span>
          </Tooltip>
        </div>
        {error != null && (
          <div style={{ color: "rgb(220,53,69)", paddingTop: 8 }}>{error}</div>
        )}
        {!loading && error == null && identities.length === 0 && (
          <div style={{ paddingTop: 8 }}>{"No apps are approved for your VerusIDs."}</div>
        )}
      </WalletPaper>
      {identities.map(identity => (
        <WalletPaper key={identity.identityID} style={{ marginBottom: 16 }}>
          <h6
            className="card-title"
            style={{ fontSize: 14, margin: 0, width: "100%" }}
          >
            {`${identity.name}@`}
          </h6>
          {identity.problems.map((problem, index) => (
            <div key={index} style={{ color: "rgb(220,53,69)", paddingTop: 8 }}>{problem}</div>
          ))}
          {identity.apps.map(app => {
            const busy = busyApp === this.appKey(identity, app)
            const revoking = this.revoking(identity, app)

            return (
              <div
                key={`${app.appID}:${app.delegateID}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: 12
                }}
              >
                <div style={{ overflow: "hidden" }}>
                  <div style={{ fontWeight: 600 }}>{app.appName}</div>
                  <div style={{ fontSize: 12, color: "rgb(111,111,111)" }}>
                    {`Instance: ${app.delegateName}`}
                  </div>
                  {app.storage != null && app.storage.length > 0 && (
                    <div style={{ fontSize: 12, color: "rgb(111,111,111)" }}>
                      {`Shared storage: ${app.storage.map(storage => storage.name).join(", ")}`}
                    </div>
                  )}
                </div>
                <Button
                  variant="outlined"
                  color="secondary"
                  size="small"
                  disabled={busyApp != null || revoking}
                  onClick={() => this.confirmRevoke(identity, app)}
                >
                  {busy ? <CircularProgress size={16} /> : revoking ? "Revocation pending" : "Revoke"}
                </Button>
              </div>
            )
          })}
          {(identity.storage || []).map(storage => {
            const target = this.storageTarget(storage)
            const busy = busyApp === this.appKey(identity, target)
            const revoking = this.revoking(identity, target)

            return (
              <div
                key={`storage:${storage.identityID}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: 12
                }}
              >
                <div style={{ overflow: "hidden" }}>
                  <div style={{ fontWeight: 600 }}>{storage.name}</div>
                  <div style={{ fontSize: 12, color: "rgb(111,111,111)" }}>
                    {storage.apps.length > 0
                      ? `Storage shared with: ${storage.apps.join(", ")}`
                      : "Shared storage with no approval left. An app key may still be on it."}
                  </div>
                </div>
                <Button
                  variant="outlined"
                  color="secondary"
                  size="small"
                  disabled={busyApp != null || revoking}
                  onClick={() => this.confirmRevoke(identity, target)}
                >
                  {busy ? <CircularProgress size={16} /> : revoking ? "Removal pending" : "Remove app access"}
                </Button>
              </div>
            )
          })}
        </WalletPaper>
      ))}
    </div>
  )
}
