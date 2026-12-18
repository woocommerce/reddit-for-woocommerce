/**
 * Internal dependencies
 */
import getConnectedJetpackInfo from '~/utils/getConnectedJetpackInfo';
import AccountCard, { APPEARANCE } from '~/components/account-card';
import ConnectedIconLabel from '~/components/connected-icon-label';
import './connected-wpcom-account-card.scss';

const ConnectedWPComAccountCard = ( { jetpack } ) => {
	return (
		<AccountCard
			className="rfw-connected-wpcom-account-card"
			appearance={ APPEARANCE.WPCOM }
			description={ getConnectedJetpackInfo( jetpack ) }
			indicator={ <ConnectedIconLabel /> }
		/>
	);
};

export default ConnectedWPComAccountCard;
