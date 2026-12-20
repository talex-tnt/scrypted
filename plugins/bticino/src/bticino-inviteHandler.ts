import { SipRequestHandler, SipRequest } from "../../sip/src/sip-manager"
import { BticinoSipCamera } from "./bticino-camera"
import { stringifyUri } from '@slyoldfox/sip'

// Delay before an incoming call is reported as a doorbell press (see INVITE handling below)
const DOORBELL_DELAY_MS = 2500

export class InviteHandler extends SipRequestHandler {
    constructor( private sipCamera : BticinoSipCamera ) {
        super()
        this.sipCamera.binaryState = false
    }

    handle(request: SipRequest) {
        //TODO: restrict this to call from:c300x@ AND to:alluser@ ?
        if( request.method == 'CANCEL' ) {
            let reason = request.headers["reason"] ? ( ' - ' + request.headers["reason"] ) : ''
            this.sipCamera.console.log('CANCEL voice call from: ' + stringifyUri( request.headers.from.uri ) + ' to: ' + stringifyUri( request.headers.to.uri ) + reason )
            this.sipCamera?.reset()
        }
        if( request.method === 'INVITE' ) {
            this.sipCamera.console.log("INCOMING voice call from: " + stringifyUri( request.headers.from.uri ) + ' to: ' + stringifyUri( request.headers.to.uri ) )

            this.sipCamera.incomingCallRequest = request

            // Opening the camera from HomeKit makes the C300X send an INVITE that is cancelled about 1 second later
            // ("Call completed elsewhere"). Raising the doorbell right away would send a "someone rang" notification
            // and ring the HomePods every time the camera is viewed. Wait a little: a real doorbell press keeps
            // ringing, while the camera-triggered INVITE has already been cancelled (reset() clears incomingCallRequest).
            setTimeout( () => {
                if( this.sipCamera && this.sipCamera.incomingCallRequest === request )
                    this.sipCamera.binaryState = true
            }, DOORBELL_DELAY_MS )

            setTimeout( () => {
                // Assumption that flexisip only holds this call active for 20 seconds ... might be revised
                this.sipCamera?.reset()
            }, 20 * 1000 )
        }
    }


}