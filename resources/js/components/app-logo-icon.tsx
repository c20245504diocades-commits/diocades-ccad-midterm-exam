import { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
                d="M8 14H27V25C27 29.4183 23.4183 33 19 33H16C11.5817 33 8 29.4183 8 25V14Z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
            />
            <path
                d="M27 17H30C32.2091 17 34 18.7909 34 21C34 23.2091 32.2091 25 30 25H27"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
            />
            <path d="M13 5V9M19 5V9M25 5V9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
    );
}
